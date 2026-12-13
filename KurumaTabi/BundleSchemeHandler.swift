import Foundation
import WebKit
import UniformTypeIdentifiers

/// app://game/〜 を、アプリに同梱した web フォルダのファイルとして返す
/// （file:// では ES モジュールが読めないため、独自スキームで配信する）
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "app"
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
    private let queue = DispatchQueue(label: "bundle.scheme", qos: .userInitiated, attributes: .concurrent)
    private var active = Set<ObjectIdentifier>()
    private let lock = NSLock()

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task)
        lock.lock(); active.insert(id); lock.unlock()
        let url = task.request.url
        queue.async { [weak self] in
            guard let self else { return }
            var path = url?.path.removingPercentEncoding ?? "/index.html"
            if path.isEmpty || path == "/" { path = "/index.html" }
            let file = self.root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
            let inside = file.path.hasPrefix(self.root.standardizedFileURL.path)
            let data = inside ? try? Data(contentsOf: file, options: .mappedIfSafe) : nil
            DispatchQueue.main.async {
                self.lock.lock(); let alive = self.active.remove(id) != nil; self.lock.unlock()
                guard alive, let url else { return }
                guard let data else {
                    let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
                    task.didReceive(r); task.didReceive(Data()); task.didFinish()
                    return
                }
                let headers = [
                    "Content-Type": Self.mime(for: file.pathExtension),
                    "Content-Length": String(data.count),
                    "Access-Control-Allow-Origin": "*",
                    "Cache-Control": "no-cache",
                ]
                let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
                task.didReceive(r)
                task.didReceive(data)
                task.didFinish()
            }
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        lock.lock(); active.remove(ObjectIdentifier(task)); lock.unlock()
    }

    static func mime(for ext: String) -> String {
        switch ext.lowercased() {
        case "html", "htm": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "txt": return "text/plain; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "glb": return "model/gltf-binary"
        case "bin": return "application/octet-stream"
        default: return UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
