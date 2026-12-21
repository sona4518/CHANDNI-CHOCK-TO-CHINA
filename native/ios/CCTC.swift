import SwiftUI
import WebKit
import PDFKit
import UniformTypeIdentifiers

@main
struct CCTCApp: App {
    var body: some Scene { WindowGroup { StudentHome() } }
}

struct StudentHome: View {
    @State private var guide = false
    @State private var offline = false
    @State private var refresh = UUID()
    var body: some View {
        VStack(spacing: 0) {
            if guide {
                Guide()
            } else if offline {
                VStack(spacing: 20) {
                    Image(systemName: "wifi.slash").font(.largeTitle)
                    Text("CCTC could not connect. Your guide is available offline.")
                        .multilineTextAlignment(.center)
                    Button("Try again") { refresh = UUID(); offline = false }
                        .buttonStyle(.borderedProminent)
                }.padding().frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            Website(failed: $offline, guide: $guide).id(refresh)
                .frame(maxWidth: .infinity, maxHeight: guide || offline ? 0 : .infinity)
                .accessibilityHidden(guide || offline)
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

struct Website: UIViewRepresentable {
    @Binding var failed: Bool
    @Binding var guide: Bool
    func makeCoordinator() -> Delegate { Delegate(self) }
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.setURLSchemeHandler(context.coordinator, forURLScheme: "cctc")
        cfg.userContentController.addUserScript(WKUserScript(source: "window.cctcIOS=true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let view = WKWebView(frame: .zero, configuration: cfg)
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: URL(string:"cctc://study/index.html")!))
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    final class Delegate: NSObject, WKNavigationDelegate, WKURLSchemeHandler {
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
            if (error as NSError).code != NSURLErrorCancelled { parent.failed = true }
        }
        let parent: Website
        init(_ parent: Website) { self.parent = parent }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { parent.failed = true }
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { parent.failed = true }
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

