import UIKit
import WebKit
import AVFoundation
import Capacitor

// Counterstance's iOS shell (CS-204): the live game in WebKit (Apple allows no other engine on the iPhone), with what Safari
// can't give it. The user, 2026-10-10: "I had to enable a custom flag on iPhone to get it to run at 120fps".
//  - 120 Hz: the display held at 120 and WebKit's "near 60 fps" preference turned off for this app's web view (a private
//    switch: the same one Safari's feature flag flips; whether iOS 26+ still honours it inside an app is what this build tests).
//  - The whole screen: no status bar, the home bar hidden (capacitor.config.json, SystemBars), and swipes from the edges go to
//    the game first.
//  - Sound through the silent switch, and haptics the page can ask for (window.webkit.messageHandlers.haptic).
class GameViewController: CAPBridgeViewController, WKScriptMessageHandler {
    private var link: CADisplayLink?

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        GameViewController.unlockHighRefresh(config.preferences)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(WeakHandler(self), name: "haptic")
        // tells the page it runs in our shell; the game doesn't depend on it
        let tag = "window.CounterstanceShell = Object.freeze({ kind: 'ios', platform: 'ios' });"
        config.userContentController.addUserScript(WKUserScript(source: tag, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        return config
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [])
        try? AVAudioSession.sharedInstance().setActive(true)
        webView?.scrollView.contentInsetAdjustmentBehavior = .never
        webView?.isOpaque = false
        webView?.backgroundColor = .black
        view.backgroundColor = .black
        // a display link asking for 120 keeps ProMotion from settling at 60 while the page renders
        let l = CADisplayLink(target: self, selector: #selector(tick))
        l.preferredFrameRateRange = CAFrameRateRange(minimum: 80, maximum: 120, preferred: 120)
        l.add(to: .main, forMode: .common)
        link = l
    }

    // each tick wakes WebKit's content process at the display's rate (a private call; skipped if it's gone)
    @objc private func tick() {
        let sel = NSSelectorFromString("_updateVisibleContentRects")
        if let w = webView, w.responds(to: sel) { w.perform(sel) }
    }

    // WebKit's preference "PreferPageRenderingUpdatesNear60FPSEnabled", turned off before the web view exists
    static func unlockHighRefresh(_ prefs: WKPreferences) {
        let featuresSel = NSSelectorFromString("_features"), setSel = NSSelectorFromString("_setEnabled:forFeature:")
        guard (WKPreferences.self as AnyObject).responds(to: featuresSel), prefs.responds(to: setSel),
              let list = (WKPreferences.self as AnyObject).perform(featuresSel)?.takeUnretainedValue() as? [NSObject] else { return }
        typealias SetFn = @convention(c) (AnyObject, Selector, Bool, AnyObject) -> Void
        let set = unsafeBitCast(prefs.method(for: setSel), to: SetFn.self)
        for f in list where (f.value(forKey: "key") as? String) == "PreferPageRenderingUpdatesNear60FPSEnabled" { set(prefs, setSel, false, f) }
    }

    // haptics: postMessage({ style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft', intensity: 0..1 })
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "haptic" else { return }
        let body = message.body as? [String: Any] ?? [:]
        let styles: [String: UIImpactFeedbackGenerator.FeedbackStyle] = ["light": .light, "medium": .medium, "heavy": .heavy, "rigid": .rigid, "soft": .soft]
        let gen = UIImpactFeedbackGenerator(style: styles[body["style"] as? String ?? "medium"] ?? .medium)
        gen.impactOccurred(intensity: CGFloat(body["intensity"] as? Double ?? 1))
    }

    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
}

// the content controller holds its handlers strongly; this keeps it from holding the view controller
private class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.userContentController(c, didReceive: m) }
}
