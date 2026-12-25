import Foundation
import StoreKit
import XCTest
@testable import PopNativePlugin

private final class FakeCloudStore: CloudKeyValueStore {
    var values: [String: String] = [:]
    var syncResult = true
    var syncCount = 0

    func string(forKey aKey: String) -> String? { values[aKey] }
    func set(_ aString: String?, forKey aKey: String) { values[aKey] = aString }
    func synchronize() -> Bool {
        syncCount += 1
        return syncResult
    }
}

private final class FakeStoreBackend: PopStoreBackend {
    var price: String? = "$4.99"
    var priceError: Error?
    var owned = false
    var build: Int?
    var purchaseOutcome: PopStoreKit.PurchaseOutcome = .owned
    var purchaseError: Error?
    var restoreResult = false
    var restoreError: Error?

    func displayPrice(for id: String) async throws -> String? {
        if let priceError { throw priceError }
        return id == "com.rsm.poplegends.fullgame" ? price : nil
    }

    func owns(_ id: String) async -> Bool { owned }

    @MainActor
    func purchase(_ id: String) async throws -> PopStoreKit.PurchaseOutcome {
        if let purchaseError { throw purchaseError }
        if purchaseOutcome == .owned { owned = true }
        return purchaseOutcome
    }

    func restore(_ id: String) async throws -> Bool {
        if let restoreError { throw restoreError }
        return restoreResult
    }

    func firstBuild() async -> Int? { build }
}

final class PopNativePluginTests: XCTestCase {
    private let sku = "com.rsm.poplegends.fullgame"

    func testCloudChangeReasonMapping() {
        XCTAssertEqual(
            PopCloudChange.reason(from: [
                NSUbiquitousKeyValueStoreChangeReasonKey: NSUbiquitousKeyValueStoreAccountChange
            ]),
            "account"
        )
        XCTAssertEqual(
            PopCloudChange.reason(from: [
                NSUbiquitousKeyValueStoreChangeReasonKey: NSUbiquitousKeyValueStoreQuotaViolationChange
            ]),
            "quota"
        )
        XCTAssertEqual(
            PopCloudChange.reason(from: [
                NSUbiquitousKeyValueStoreChangeReasonKey: NSUbiquitousKeyValueStoreServerChange
            ]),
            "change"
        )
        XCTAssertEqual(PopCloudChange.reason(from: nil), "change")
    }

    func testCloudAccountLoadAndSave() throws {
        let cloud = FakeCloudStore()
        let service = PopNativeService(cloud: cloud, store: FakeStoreBackend())

        XCTAssertEqual(service.account().ready, true)
        XCTAssertEqual(service.account().signIn, false)
        XCTAssertEqual(service.loadSaves(), [])

        try service.saveText("{\"v\":1}")
        XCTAssertEqual(service.loadSaves(), ["{\"v\":1}"])

        XCTAssertThrowsError(try service.saveText(nil)) { error in
            XCTAssertEqual(
                error as? PopNativeService.ServiceError,
                .rejected(message: "Missing save", code: nil)
            )
        }

        cloud.syncResult = false
        XCTAssertEqual(service.account().ready, false)
        XCTAssertEqual(service.signIn(), false)
        XCTAssertThrowsError(try service.saveText("{\"v\":2}")) { error in
            XCTAssertEqual(
                error as? PopNativeService.ServiceError,
                .rejected(message: "iCloud is unavailable", code: nil)
            )
        }
    }

    func testProductAndOwnershipPaths() async throws {
        let store = FakeStoreBackend()
        let service = PopNativeService(cloud: FakeCloudStore(), store: store)

        let price = try await service.productPrice(id: sku)
        XCTAssertEqual(price, "$4.99")

        do {
            _ = try await service.productPrice(id: "")
            XCTFail("Expected missing product error")
        } catch let error as PopNativeService.ServiceError {
            XCTAssertEqual(error, .rejected(message: "Missing product", code: nil))
        }

        do {
            _ = try await service.productPrice(id: "com.rsm.poplegends.missing")
            XCTFail("Expected unavailable error")
        } catch let error as PopNativeService.ServiceError {
            XCTAssertEqual(error, .rejected(message: "Not for sale", code: "unavailable"))
        }

        store.owned = false
        store.build = 100093
        let early = try await service.ownership(id: sku)
        XCTAssertEqual(early.owned, false)
        XCTAssertEqual(early.firstBuild, 100093)

        store.owned = true
        store.build = nil
        let paid = try await service.ownership(id: sku)
        XCTAssertEqual(paid.owned, true)
        XCTAssertNil(paid.firstBuild)
    }

    @MainActor
    func testPurchaseAndRestoreOutcomes() async throws {
        let store = FakeStoreBackend()
        let service = PopNativeService(cloud: FakeCloudStore(), store: store)

        store.purchaseOutcome = .owned
        let owned = try await service.purchaseState(id: sku)
        XCTAssertEqual(owned, "owned")

        store.purchaseOutcome = .pending
        let pending = try await service.purchaseState(id: sku)
        XCTAssertEqual(pending, "pending")

        store.purchaseOutcome = .canceled
        let canceled = try await service.purchaseState(id: sku)
        XCTAssertEqual(canceled, "canceled")

        store.purchaseOutcome = .unverified
        do {
            _ = try await service.purchaseState(id: sku)
            XCTFail("Expected unverified rejection")
        } catch let error as PopNativeService.ServiceError {
            XCTAssertEqual(error, .rejected(message: "Purchase not verified", code: "unverified"))
        }

        store.purchaseOutcome = .unavailable
        do {
            _ = try await service.purchaseState(id: sku)
            XCTFail("Expected unavailable rejection")
        } catch let error as PopNativeService.ServiceError {
            XCTAssertEqual(error, .rejected(message: "Not for sale", code: "unavailable"))
        }

        store.restoreResult = true
        let restored = try await service.restoreOwnership(id: sku)
        XCTAssertTrue(restored)

        store.restoreError = StoreKitError.userCancelled
        do {
            _ = try await service.restoreOwnership(id: sku)
            XCTFail("Expected canceled rejection")
        } catch let error as PopNativeService.ServiceError {
            XCTAssertEqual(error, .rejected(message: "Canceled", code: "canceled"))
        }
    }
}
