// Run on the macOS build host. A running simulator and the native toolbar
// alone do not establish that WKWebView rendered the student home screen.
import Foundation
import Vision

guard CommandLine.arguments.count == 2 else { exit(2) }
let url = URL(fileURLWithPath: CommandLine.arguments[1])
let text = VNRecognizeTextRequest()
text.recognitionLevel = .fast
text.recognitionLanguages = ["en-US"]
text.usesLanguageCorrection = false
do {
    try VNImageRequestHandler(url: url, options: [:]).perform([text])
} catch {
    print("Cannot inspect simulator capture: \(error)")
    exit(2)
}

let words = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }
let page = words.joined().lowercased().filter { $0.isLetter }
let features = ["scholarship", "researchmonitor", "themeexplorer", "searchacrosscctc"]
let navigation = ["explore", "myapplications", "sanctuary", "updates", "signin", "autotheme"]
let found = features.filter { page.contains($0) }
// Do not count the word Explore inside Theme Explorer as a second control.
let otherLabels = page.replacingOccurrences(of: "themeexplorer", with: "")
let controls = navigation.filter { otherLabels.contains($0) }
print("Detected study features \(found) and navigation \(controls)")
guard !found.isEmpty && found.count + controls.count >= 2 else { exit(1) }
