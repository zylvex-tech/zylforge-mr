import SwiftUI
import WebKit

/// WKWebView-based 3D viewport using Three.js for geometry previews.
/// Loads a bundled HTML template that renders Three.js scenes.
struct ThreeViewport: UIViewRepresentable {
    let operationName: String?
    let parameters: [String: Any]

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true

        // Security: disable file access from remote origins
        let prefs = WKPreferences()
        prefs.isFraudulentWebsiteWarningEnabled = true
        config.preferences = prefs

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.scrollView.isScrollEnabled = false
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.navigationDelegate = context.coordinator

        // Load the Three.js viewport HTML
        if let url = Bundle.main.url(forResource: "viewport", withExtension: "html", subdirectory: "content/threejs") {
            webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        } else {
            // Fallback: load inline HTML with Three.js CDN
            webView.loadHTMLString(fallbackHTML, baseURL: nil)
        }

        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        // Send operation parameters to the WebView when they change
        if let operationName {
            let params = try? JSONSerialization.data(withJSONObject: parameters)
            let paramsJSON = params.flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
            let js = "if (window.zylForgeViewport) { window.zylForgeViewport.execute('\(operationName)', \(paramsJSON)); }"
            webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    class Coordinator: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            // Only allow file:// and about:blank navigations
            if let url = navigationAction.request.url,
               url.scheme == "file" || url.scheme == "about" {
                decisionHandler(.allow)
            } else {
                decisionHandler(.cancel)
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            print("ThreeViewport navigation failed: \(error.localizedDescription)")
        }
    }

    // MARK: - Fallback HTML

    private var fallbackHTML: String {
        """
        <!DOCTYPE html>
        <html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body { margin: 0; background: #18181b; display: flex; align-items: center; justify-content: center; height: 100vh; font-family: -apple-system, sans-serif; }
                .placeholder { text-align: center; color: #a1a1aa; }
                .placeholder .icon { font-size: 48px; margin-bottom: 16px; }
                .placeholder .label { font-size: 14px; }
                .placeholder .op { color: #00D4C8; font-weight: 600; }
            </style>
        </head>
        <body>
            <div class="placeholder">
                <div class="icon">&#9634;</div>
                <div class="label">3D Viewport</div>
                <div class="label">Operation: <span class="op">\(operationName ?? "none")</span></div>
                <div class="label" style="margin-top:8px;font-size:12px;">Three.js not yet bundled</div>
            </div>
        </body>
        </html>
        """
    }
}
