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

/// StoreKit 2 queries isolated from Capacitor so XCTest / SKTestSession can exercise them directly.
public enum PopStoreKit {
    public enum PurchaseOutcome: Equatable {
        case owned
        case pending
        case canceled
        case unverified
        case unavailable
    }

    public static func displayPrice(for id: String) async throws -> String? {
        try await Product.products(for: [id]).first?.displayPrice
    }

    public static func owns(_ id: String) async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case let .verified(transaction) = result, transaction.productID == id,
               transaction.revocationDate == nil { return true }
        }
        return false
    }

    @MainActor
    public static func purchase(_ id: String) async throws -> PurchaseOutcome {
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

    public static func restore(_ id: String) async throws -> Bool {
        try await AppStore.sync()
        return await owns(id)
    }

    /// The build this Apple Account first downloaded, so early players keep everything.
    public static func firstBuild() async -> Int? {
        guard #available(iOS 16.0, *), case let .verified(app)? = try? await AppTransaction.shared,
              app.environment == .production else { return nil }
        return Int(app.originalAppVersion)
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

    public var cloud: CloudKeyValueStore = NSUbiquitousKeyValueStore.default
    private let saveKey = "pop-save-v1"
    private var updates: Task<Void, Never>?

    override public func load() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(cloudChanged(_:)),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: cloud)
        cloud.synchronize()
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

    // MARK: iCloud

    @objc func account(_ call: CAPPluginCall) {
        // The key-value store doesn't say whether the player is signed in to iCloud. Without an
        // account it keeps the save on this device and uploads it after the player signs in.
        call.resolve(["ready": cloud.synchronize(), "signIn": false])
    }

    @objc func signIn(_ call: CAPPluginCall) {
        call.resolve(["ready": cloud.synchronize()])
    }

    @objc func load(_ call: CAPPluginCall) {
        cloud.synchronize()
        call.resolve(["saves": [cloud.string(forKey: saveKey)].compactMap { $0 }])
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let text = call.getString("text") else { return call.reject("Missing save") }
        cloud.set(text, forKey: saveKey)
        if cloud.synchronize() { call.resolve() } else { call.reject("iCloud is unavailable") }
    }

    // MARK: Full game

    private func id(_ call: CAPPluginCall) -> String? {
        guard let id = call.getString("id"), !id.isEmpty else {
            call.reject("Missing product")
            return nil
        }
        return id
    }

    @objc func product(_ call: CAPPluginCall) {
        guard let id = id(call) else { return }
        Task {
            do {
                guard let price = try await PopStoreKit.displayPrice(for: id) else {
                    return call.reject("Not for sale", "unavailable")
                }
                call.resolve(["price": price])
            } catch { call.reject(error.localizedDescription, "unavailable") }
        }
    }

    @objc func owned(_ call: CAPPluginCall) {
        guard let id = id(call) else { return }
        Task {
            var out: JSObject = ["owned": await PopStoreKit.owns(id)]
            if let build = await PopStoreKit.firstBuild() { out["firstBuild"] = build }
            call.resolve(out)
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = id(call) else { return }
        Task { @MainActor in
            do {
                switch try await PopStoreKit.purchase(id) {
                case .owned: call.resolve(["state": "owned"])
                case .pending: call.resolve(["state": "pending"])
                case .canceled: call.resolve(["state": "canceled"])
                case .unverified: call.reject("Purchase not verified", "unverified")
                case .unavailable: call.reject("Not for sale", "unavailable")
                }
            } catch { call.reject(error.localizedDescription, "failed") }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        guard let id = id(call) else { return }
        Task {
            do {
                call.resolve(["owned": try await PopStoreKit.restore(id)])
            } catch StoreKitError.userCancelled {
                call.reject("Canceled", "canceled")
            } catch { call.reject(error.localizedDescription, "failed") }
        }
    }
}
