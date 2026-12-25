import Capacitor
import Foundation
import StoreKit

/// Minimal key-value surface backed by NSUbiquitousKeyValueStore in production and fakes in tests.
public protocol CloudKeyValueStore: AnyObject {
    func string(forKey aKey: String) -> String?
    func set(_ aString: String?, forKey aKey: String)
    @discardableResult func synchronize() -> Bool
}

extension NSUbiquitousKeyValueStore: CloudKeyValueStore {}

/// Maps NSUbiquitousKeyValueStoreChangeReasonKey values to JS event reasons.
public enum PopCloudChange {
    public static func reason(from userInfo: [AnyHashable: Any]?) -> String {
        switch userInfo?[NSUbiquitousKeyValueStoreChangeReasonKey] as? Int {
        case NSUbiquitousKeyValueStoreAccountChange:
            return "account"
        case NSUbiquitousKeyValueStoreQuotaViolationChange:
            return "quota"
        default:
            return "change"
        }
    }
}

/// StoreKit 2 backend surface, backed by Apple's StoreKit 2 in production and fakes in tests.
public protocol PopStoreBackend {
    func displayPrice(for id: String) async throws -> String?
    func owns(_ id: String) async -> Bool
    @MainActor func purchase(_ id: String) async throws -> PopStoreKit.PurchaseOutcome
    func restore(_ id: String) async throws -> Bool
    func firstBuild() async -> Int?
}

/// Live StoreKit 2 implementation.
public struct PopStoreKit: PopStoreBackend {
    public enum PurchaseOutcome: Equatable {
        case owned
        case pending
        case canceled
        case unverified
        case unavailable
    }

    public init() {}

    public func displayPrice(for id: String) async throws -> String? {
        try await Product.products(for: [id]).first?.displayPrice
    }

    public func owns(_ id: String) async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case let .verified(transaction) = result, transaction.productID == id,
               transaction.revocationDate == nil { return true }
        }
        return false
    }

    @MainActor
    public func purchase(_ id: String) async throws -> PurchaseOutcome {
        guard let product = try await Product.products(for: [id]).first else {
            return .unavailable
        }
        switch try await product.purchase() {
        case let .success(.verified(transaction)):
            await transaction.finish()
            return .owned
        case .success(.unverified):
            return .unverified
        case .pending:
            return .pending
        case .userCancelled:
            return .canceled
        @unknown default:
            return .canceled
        }
    }

    public func restore(_ id: String) async throws -> Bool {
        try await AppStore.sync()
        return await owns(id)
    }

    /// The build this Apple Account first downloaded, so early players keep everything.
    public func firstBuild() async -> Int? {
        guard #available(iOS 16.0, *), case let .verified(app)? = try? await AppTransaction.shared,
              app.environment == .production else { return nil }
        return Int(app.originalAppVersion)
    }
}

/// Testable service layer behind PopNativePlugin.
public final class PopNativeService {
    public enum ServiceError: Error, Equatable {
        case rejected(message: String, code: String?)
    }

    public let cloud: CloudKeyValueStore
    public let store: PopStoreBackend
    private let saveKey: String

    public init(
        cloud: CloudKeyValueStore = NSUbiquitousKeyValueStore.default,
        store: PopStoreBackend = PopStoreKit(),
        saveKey: String = "pop-save-v1"
    ) {
        self.cloud = cloud
        self.store = store
        self.saveKey = saveKey
    }

    public func account() -> (ready: Bool, signIn: Bool) {
        (cloud.synchronize(), false)
    }

    public func signIn() -> Bool {
        cloud.synchronize()
    }

    public func loadSaves() -> [String] {
        _ = cloud.synchronize()
        return [cloud.string(forKey: saveKey)].compactMap { $0 }
    }

    public func saveText(_ text: String?) throws {
        guard let text else { throw ServiceError.rejected(message: "Missing save", code: nil) }
        cloud.set(text, forKey: saveKey)
        if !cloud.synchronize() {
            throw ServiceError.rejected(message: "iCloud is unavailable", code: nil)
        }
    }

    public func productPrice(id: String?) async throws -> String {
        guard let id, !id.isEmpty else {
            throw ServiceError.rejected(message: "Missing product", code: nil)
        }
        do {
            guard let price = try await store.displayPrice(for: id) else {
                throw ServiceError.rejected(message: "Not for sale", code: "unavailable")
            }
            return price
        } catch let err as ServiceError {
            throw err
        } catch {
            throw ServiceError.rejected(message: error.localizedDescription, code: "unavailable")
        }
    }

    public func ownership(id: String?) async throws -> (owned: Bool, firstBuild: Int?) {
        guard let id, !id.isEmpty else {
            throw ServiceError.rejected(message: "Missing product", code: nil)
        }
        async let owned = store.owns(id)
        async let build = store.firstBuild()
        return await (owned, build)
    }

    @MainActor
    public func purchaseState(id: String?) async throws -> String {
        guard let id, !id.isEmpty else {
            throw ServiceError.rejected(message: "Missing product", code: nil)
        }
        do {
            switch try await store.purchase(id) {
            case .owned: return "owned"
            case .pending: return "pending"
            case .canceled: return "canceled"
            case .unverified:
                throw ServiceError.rejected(message: "Purchase not verified", code: "unverified")
            case .unavailable:
                throw ServiceError.rejected(message: "Not for sale", code: "unavailable")
            }
        } catch let err as ServiceError {
            throw err
        } catch {
            throw ServiceError.rejected(message: error.localizedDescription, code: "failed")
        }
    }

    public func restoreOwnership(id: String?) async throws -> Bool {
        guard let id, !id.isEmpty else {
            throw ServiceError.rejected(message: "Missing product", code: nil)
        }
        do {
            return try await store.restore(id)
        } catch StoreKitError.userCancelled {
            throw ServiceError.rejected(message: "Canceled", code: "canceled")
        } catch let err as ServiceError {
            throw err
        } catch {
            throw ServiceError.rejected(message: error.localizedDescription, code: "failed")
        }
    }
}

/// Saves progress in the player's own iCloud and sells the full game.
@objc(PopNativePlugin)
public class PopNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PopNativePlugin"
    public let jsName = "PopNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "account", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "product", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "owned", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]

    private let service = PopNativeService()
    private var updates: Task<Void, Never>?

    override public func load() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(cloudChanged(_:)),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: service.cloud)
        service.cloud.synchronize()
        // Ask to Buy approvals, refunds and purchases on another device arrive here.
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                guard case let .verified(transaction) = result else { continue }
                await transaction.finish()
                self?.notifyListeners("purchaseChanged", data: [:], retainUntilConsumed: true)
            }
        }
    }

    deinit {
        updates?.cancel()
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func cloudChanged(_ notification: Notification) {
        let reason = PopCloudChange.reason(from: notification.userInfo)
        notifyListeners("cloudChanged", data: ["reason": reason], retainUntilConsumed: true)
    }

    private func reject(_ call: CAPPluginCall, _ error: PopNativeService.ServiceError) {
        switch error {
        case let .rejected(message, code):
            if let code { call.reject(message, code) } else { call.reject(message) }
        }
    }

    // MARK: iCloud

    @objc func account(_ call: CAPPluginCall) {
        // The key-value store doesn't say whether the player is signed in to iCloud. Without an
        // account it keeps the save on this device and uploads it after the player signs in.
        let state = service.account()
        call.resolve(["ready": state.ready, "signIn": state.signIn])
    }

    @objc func signIn(_ call: CAPPluginCall) {
        call.resolve(["ready": service.signIn()])
    }

    @objc func load(_ call: CAPPluginCall) {
        call.resolve(["saves": service.loadSaves()])
    }

    @objc func save(_ call: CAPPluginCall) {
        do {
            try service.saveText(call.getString("text"))
            call.resolve()
        } catch let err as PopNativeService.ServiceError {
            reject(call, err)
        } catch {
            call.reject(error.localizedDescription)
        }
    }

    // MARK: Full game

    @objc func product(_ call: CAPPluginCall) {
        let id = call.getString("id")
        Task {
            do {
                call.resolve(["price": try await service.productPrice(id: id)])
            } catch let err as PopNativeService.ServiceError {
                reject(call, err)
            }
        }
    }

    @objc func owned(_ call: CAPPluginCall) {
        let id = call.getString("id")
        Task {
            do {
                let status = try await service.ownership(id: id)
                var out: JSObject = ["owned": status.owned]
                if let build = status.firstBuild { out["firstBuild"] = build }
                call.resolve(out)
            } catch let err as PopNativeService.ServiceError {
                reject(call, err)
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        let id = call.getString("id")
        Task { @MainActor in
            do {
                call.resolve(["state": try await service.purchaseState(id: id)])
            } catch let err as PopNativeService.ServiceError {
                reject(call, err)
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        let id = call.getString("id")
        Task {
            do {
                call.resolve(["owned": try await service.restoreOwnership(id: id)])
            } catch let err as PopNativeService.ServiceError {
                reject(call, err)
            }
        }
    }
}
