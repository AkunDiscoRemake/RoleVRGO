import UIKit
import WebKit

@main
final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let screen = UIWindow(frame: UIScreen.main.bounds)
        screen.rootViewController = GameController()
        screen.makeKeyAndVisible()
        window = screen
        return true
    }
}

final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let home = URL(string: "https://akundiscoremake.github.io/RoleVRGO/?app=ios-120")!
    private var web: WKWebView!
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override func loadView() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.isOpaque = false
        web.backgroundColor = .black
        view = web
        start()
    }
    private func start() {
        web.load(URLRequest(url: home, cachePolicy: .reloadIgnoringLocalCacheData))
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.targetFrame != nil && (action.targetFrame?.isMainFrame == false || (url.scheme == "https" && url.host == home.host && url.path.hasPrefix("/RoleVRGO/"))) {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            if url.scheme == "https" && action.navigationType == .linkActivated { UIApplication.shared.open(url) }
        }
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { start() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        let alert = UIAlertController(title: "RoleVRGO", message: "Confira sua conexão e tente novamente.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Tentar novamente", style: .default) { [weak self] _ in self?.start() })
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let box = UIAlertController(title: "RoleVRGO", message: prompt, preferredStyle: .alert)
        box.addTextField { $0.text = defaultText }
        box.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(nil) })
        box.addAction(UIAlertAction(title: "OK", style: .default) { [weak box] _ in completionHandler(box?.textFields?.first?.text) })
        present(box, animated: true)
    }
}
