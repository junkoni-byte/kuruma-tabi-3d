import Foundation

/// ゲームのセーブ（localStorage）の控えを、アプリの書類フォルダにも残す。
/// 起動時に WebKit 側の保存が空なら、この控えから書き戻す。
final class SaveStore {
    private let url: URL
    private var data: [String: String]
    private let queue = DispatchQueue(label: "save.store")
    private var pending = false

    init() {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        url = dir.appendingPathComponent("saves.json")
        if let d = try? Data(contentsOf: url),
           let obj = try? JSONSerialization.jsonObject(with: d) as? [String: String] {
            data = obj
        } else {
            data = [:]
        }
    }

    func bootstrapScript() -> String {
        let json = (try? JSONSerialization.data(withJSONObject: data)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return """
        (function(){
          var saved = \(json);
          try {
            if (localStorage.length === 0) { for (var k in saved) { localStorage.setItem(k, saved[k]); } }
          } catch (e) {}
          var post = function(m){ try { window.webkit.messageHandlers.store.postMessage(m); } catch (e) {} };
          var P = Storage.prototype, set = P.setItem, rem = P.removeItem, clr = P.clear;
          P.setItem = function(k, v){ set.call(this, k, v); if (this === window.localStorage) post({op:'set', k:String(k), v:String(v)}); };
          P.removeItem = function(k){ rem.call(this, k); if (this === window.localStorage) post({op:'rem', k:String(k)}); };
          P.clear = function(){ clr.call(this); if (this === window.localStorage) post({op:'clear'}); };
        })();
        """
    }

    func apply(_ msg: [String: Any]) {
        switch msg["op"] as? String {
        case "set": if let k = msg["k"] as? String, let v = msg["v"] as? String { data[k] = v }
        case "rem": if let k = msg["k"] as? String { data.removeValue(forKey: k) }
        case "clear": data.removeAll()
        default: return
        }
        scheduleWrite()
    }

    private func scheduleWrite() {
        guard !pending else { return }
        pending = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { [weak self] in
            guard let self else { return }
            self.pending = false
            let snapshot = self.data
            let url = self.url
            self.queue.async {
                if let d = try? JSONSerialization.data(withJSONObject: snapshot) {
                    try? d.write(to: url, options: .atomic)
                }
            }
        }
    }
}
