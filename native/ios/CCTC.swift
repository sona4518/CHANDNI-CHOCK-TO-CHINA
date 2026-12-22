import SwiftUI
import WebKit
import PDFKit
import UniformTypeIdentifiers

@main
struct CCTCApp: App {
    var body: some Scene { WindowGroup { StudentHome() } }
}

enum HomePhase {
    case opening, retrying, ready, unavailable
    var isStarting: Bool { self == .opening || self == .retrying }
}

struct StudentHome: View {
    @State private var guide = false
    @Environment(\.scenePhase) private var scenePhase
    @State private var phase = HomePhase.opening
    @State private var refresh = UUID()
    private func restart(_ next: HomePhase) {
        phase = next
        refresh = UUID()
    }

    // A suspended app, a reader in the guide or a slow network request on
    // an already usable page must never cause a reload of student work.
    @MainActor private func watchStartup(_ id: UUID) async {
        var activeSeconds = 0
        while phase.isStarting && id == refresh {
            do { try await Task.sleep(nanoseconds: 1_000_000_000) }
            catch { return }
            guard !Task.isCancelled, phase.isStarting, id == refresh else { return }
            guard scenePhase == .active && !guide else { continue }
            activeSeconds += 1
            if activeSeconds >= (phase == .opening ? 45 : 75) {
                if phase == .opening { restart(.retrying) }
                else { phase = .unavailable }
                return
            }
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            if guide {
                Guide()
            } else if phase == .unavailable {
                VStack(spacing: 20) {
                    Image(systemName: "book.closed").font(.largeTitle)
                    Text("CCTC could not open this page. Try again, open the offline guide or continue in Safari.")
                        .multilineTextAlignment(.center)
                    Button("Try again") { restart(.opening) }
                        .buttonStyle(.borderedProminent)
                }.padding().frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            Website(phase: $phase, guide: $guide)
                .id(refresh)
                .frame(maxWidth: .infinity, maxHeight: guide || phase == .unavailable ? 0 : .infinity)
                .accessibilityHidden(guide || phase != .ready)
                .overlay {
                    if phase.isStarting && !guide {
                        VStack(spacing: 18) {
                            Image(systemName: "book.fill").font(.largeTitle)
                            Text("Chandni Chowk to China").font(.title2.bold())
                            ProgressView(phase == .opening ? "Opening your study desk…" : "Taking longer than usual. Trying again…")
                                .tint(.white)
                        }
                        .multilineTextAlignment(.center)
                        .padding()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .foregroundStyle(.white)
                        .background(LinearGradient(colors: [Color(red: 0.03, green: 0.14, blue: 0.2), Color(red: 0.04, green: 0.30, blue: 0.30)], startPoint: .topLeading, endPoint: .bottomTrailing))
                    }
                }
                .task(id: refresh) { await watchStartup(refresh) }
            Divider()
            HStack {
                Button { guide.toggle() } label: {
                    Label(guide ? "Back to CCTC" : "Offline guide", systemImage: guide ? "arrow.left" : "book")
                }
                Spacer()
                Link(destination: URL(string: "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/")!) {
                    Label("Safari", systemImage: "safari")
                }
            }.padding().tint(.teal)
        }
    }
}

struct Guide: UIViewRepresentable {
    func makeUIView(context: Context) -> PDFView {
        let view = PDFView()
        if let url = Bundle.main.url(forResource: "CCTC-Guide", withExtension: "pdf") {
            view.document = PDFDocument(url: url)
            view.autoScales = true
            view.displayMode = .singlePageContinuous
        }
        return view
    }
    func updateUIView(_ view: PDFView, context: Context) {}
}

// Begin the bundled navigation once the host has a real viewport. SwiftUI
// can create a zero-sized WKWebView well before its first visible layout.
final class StudyWebView: WKWebView {
    private var started = false
    override func didMoveToWindow() {
        super.didMoveToWindow()
        startOnceVisible()
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        startOnceVisible()
    }
    private func startOnceVisible() {
        guard !started, window != nil, !bounds.isEmpty else { return }
        started = true
        load(URLRequest(url: URL(string: "cctc://study/index.html")!))
    }
}

struct Website: UIViewRepresentable {
    @Binding var phase: HomePhase
    @Binding var guide: Bool
    func makeCoordinator() -> Delegate { Delegate(self) }
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.setURLSchemeHandler(context.coordinator, forURLScheme: "cctc")
        // Wait for the actual bundled page to have a layout. Neither a
        // completed URL request nor the native toolbar proves it rendered.
        let startup = """
        window.cctcIOS = true;
        document.addEventListener("DOMContentLoaded", () => {
            function afterLayout() {
                if (!document.querySelector("#awardsOpen") || !document.querySelector("#q")) return;
                if (!document.body.getBoundingClientRect().width) {
                    requestAnimationFrame(afterLayout);
                    return;
                }
                requestAnimationFrame(() => window.webkit.messageHandlers.studyVisible.postMessage("ready"));
            }
            requestAnimationFrame(afterLayout);
        }, { once: true });
        """
        cfg.userContentController.add(context.coordinator, name: "studyVisible")
        cfg.userContentController.addUserScript(WKUserScript(source: startup, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let view = StudyWebView(frame: .zero, configuration: cfg)
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: Delegate) {
        coordinator.active = false
        view.navigationDelegate = nil
        view.configuration.userContentController.removeScriptMessageHandler(forName: "studyVisible")
        view.stopLoading()
    }
    final class Delegate: NSObject, WKNavigationDelegate, WKURLSchemeHandler, WKScriptMessageHandler {
        var active = true
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard active, parent.phase.isStarting, message.frameInfo.isMainFrame,
                  let url = message.webView?.url, url.scheme == "cctc", url.host == "study",
                  message.name == "studyVisible", message.body as? String == "ready" else { return }
            parent.phase = .ready
        }
        func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
            guard let url = task.request.url, url.host == "study",
                  let path = url.path.removingPercentEncoding,
                  path == "/" + url.lastPathComponent,
                  !path.contains(".."), !path.hasPrefix("/."),
                  let root = Bundle.main.resourceURL else {
                task.didFailWithError(URLError(.badURL)); return
            }
            let file = root.appendingPathComponent("docs").appendingPathComponent(url.lastPathComponent)
            do {
                let bytes = try Data(contentsOf: file, options: .mappedIfSafe)
                let mime = file.pathExtension == "js" ? "application/javascript" :
                    (UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream")
                task.didReceive(URLResponse(url: url, mimeType: mime, expectedContentLength: bytes.count, textEncodingName: nil))
                task.didReceive(bytes)
                task.didFinish()
            } catch { task.didFailWithError(error) }
        }
        func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            if active, (error as NSError).code != NSURLErrorCancelled { parent.phase = .unavailable }
        }
        let parent: Website
        init(_ parent: Website) { self.parent = parent }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            if active, (error as NSError).code != NSURLErrorCancelled { parent.phase = .unavailable }
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            if active { parent.phase = .unavailable }
        }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            if url.scheme == "cctc", url.host == "study" { decisionHandler(.allow); return }
            if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
            if url.scheme == "https", url.host == "sona4518.github.io", url.path.hasPrefix("/CHANDNI-CHOCK-TO-CHINA/"), action.targetFrame != nil {
                decisionHandler(.allow); return
            }
            decisionHandler(.cancel)
            guard url.scheme == "https" else { return }
            if url.host == "github.com", url.lastPathComponent == "CCTC-Illustrated-Guide.pdf" {
                parent.guide = true
            } else if url.host == "xwjtxcltbmdbciqdhdcv.supabase.co", url.path == "/auth/v1/authorize" {
                UIApplication.shared.open(URL(string:"https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#login")!)
            } else if action.navigationType == .linkActivated || action.targetFrame == nil {
                UIApplication.shared.open(url)
            }
        }
    }
}

