import Foundation
import StoreKit
import StoreKitTest
import XCTest
@testable import PopNativePlugin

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

    func testStoreKitPurchaseRefundAndAskToBuy() async throws {
        let url = try XCTUnwrap(Bundle.module.url(forResource: "PopLegends", withExtension: "storekit"))
        let session = try SKTestSession(contentsOf: url)
        session.disableDialogs = true
        session.askToBuyEnabled = false
        session.clearTransactions()

        let price = try await PopStoreKit.displayPrice(for: sku)
        XCTAssertNotNil(price)
        XCTAssertTrue(price?.contains("4.99") == true, "Expected $4.99 price, got \(String(describing: price))")

        let unknown = try await PopStoreKit.displayPrice(for: "com.rsm.poplegends.doesnotexist")
        XCTAssertNil(unknown)

        var owned = await PopStoreKit.owns(sku)
        XCTAssertFalse(owned)

        // Sandbox/Xcode environment must not grant earlyPlayer via firstBuild().
        let build = await PopStoreKit.firstBuild()
        XCTAssertNil(build)

        // Purchase succeeds and grants entitlement.
        let outcome = try await PopStoreKit.purchase(sku)
        XCTAssertEqual(outcome, .owned)
        owned = await waitForEntitlement(sku, expected: true)
        XCTAssertTrue(owned)

        // Refund revokes entitlement.
        let bought = try XCTUnwrap(session.allTransactions().first)
        try session.refundTransaction(identifier: bought.identifier)
        owned = await waitForEntitlement(sku, expected: false)
        XCTAssertFalse(owned)

        // Ask to Buy returns pending until approved.
        session.clearTransactions()
        session.askToBuyEnabled = true
        let pending = try await PopStoreKit.purchase(sku)
        XCTAssertEqual(pending, .pending)
        owned = await PopStoreKit.owns(sku)
        XCTAssertFalse(owned)

        let pendingTx = try XCTUnwrap(session.allTransactions().first)
        try session.approveAskToBuyTransaction(identifier: pendingTx.identifier)
        owned = await waitForEntitlement(sku, expected: true)
        XCTAssertTrue(owned)

        // Unknown product returns .unavailable.
        let missing = try await PopStoreKit.purchase("com.rsm.poplegends.doesnotexist")
        XCTAssertEqual(missing, .unavailable)

        session.clearTransactions()
    }

    private func waitForEntitlement(_ id: String, expected: Bool) async -> Bool {
        for _ in 0..<20 {
            let value = await PopStoreKit.owns(id)
            if value == expected { return value }
            try? await Task.sleep(nanoseconds: 50_000_000)
        }
        return await PopStoreKit.owns(id)
    }
}
