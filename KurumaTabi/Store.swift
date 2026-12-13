import Foundation
import StoreKit

/// 「旅の続き」（3〜7日目）を解放する買い切りのアプリ内課金（StoreKit 2）
@MainActor
final class Store {
    static let shared = Store()
    static let productID = "com.junkonishi.KurumaTabi3D.fulltrip"

    var onChange: (([String: Any]) -> Void)?
    private(set) var unlocked = false
    private var product: Product?
    private var updates: Task<Void, Never>?

    func start() {
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result {
                    await t.finish()
                    await self?.refresh()
                }
            }
        }
        Task { await refresh() }
    }

    func handle(_ cmd: String) async {
        switch cmd {
        case "buy": await buy()
        case "restore": await restore()
        default: await refresh()
        }
    }

    func refresh(message: String? = nil) async {
        if product == nil {
            product = try? await Product.products(for: [Self.productID]).first
        }
        var owned = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == Self.productID, t.revocationDate == nil {
                owned = true
            }
        }
        unlocked = owned
        send(message)
    }

    private func send(_ message: String?) {
        var p: [String: Any] = ["unlocked": unlocked]
        if let product { p["price"] = product.displayPrice }
        if let message { p["msg"] = message }
        onChange?(p)
    }

    private func buy() async {
        if product == nil { await refresh() }
        guard let product else {
            send("App Store につながりませんでした。通信できる場所で、もう一度お試しください。")
            return
        }
        do {
            switch try await product.purchase() {
            case .success(let verification):
                if case .verified(let t) = verification {
                    await t.finish()
                    await refresh()
                } else {
                    send("購入を確認できませんでした。もう一度お試しください。")
                }
            case .pending:
                send("購入の承認待ちです。承認されると、旅の続きが解放されます。")
            case .userCancelled:
                send(nil)
            @unknown default:
                send(nil)
            }
        } catch {
            send("購入できませんでした。時間をおいて、もう一度お試しください。")
        }
    }

    private func restore() async {
        do { try await AppStore.sync() } catch {
            await refresh(message: "App Store に確認できませんでした。通信できる場所で、もう一度お試しください。")
            return
        }
        await refresh()
        send(unlocked ? "購入を復元しました。" : "この Apple アカウントでの購入は見つかりませんでした。")
    }
}
