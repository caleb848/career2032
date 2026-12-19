// Career2032 WebKit smoke check for macOS, for machines where Playwright's
// WebKit build does not run. Loads a URL in WKWebView (Safari's engine) at a
// given size, waits for the app to render, then prints layout facts, script
// errors and CSP violations, and saves snapshots of the top of the page and
// (on result pages) the outlook. A small window opens while it runs.
//
//   swiftc -O scripts/qa/webkit-check.swift -o /tmp/webkit-check
//   /tmp/webkit-check https://career2032.netlify.app/o/registered-nurses/au 390 844 /tmp/rn-au
import Cocoa
import WebKit

let args = CommandLine.arguments
let target = args[1]
let width = CGFloat(Double(args[2])!), height = CGFloat(Double(args[3])!)
let prefix = args[4]

class D: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  var web: WKWebView!
  var win: NSWindow!
  var logs: [String] = []
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { logs.append("\(m.body)") }
  func run() {
    let cfg = WKWebViewConfiguration()
    let hook = """
    addEventListener('error',e=>{webkit.messageHandlers.log.postMessage('ERROR '+(e.message||(e.target&&(e.target.src||e.target.href))))},true);
    addEventListener('unhandledrejection',e=>webkit.messageHandlers.log.postMessage('REJECT '+e.reason));
    document.addEventListener('securitypolicyviolation',e=>webkit.messageHandlers.log.postMessage('CSP '+e.violatedDirective+' '+e.blockedURI));
    """
    cfg.userContentController.addUserScript(WKUserScript(source: hook, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    cfg.userContentController.add(self, name: "log")
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: height), configuration: cfg)
    web.navigationDelegate = self
    win = NSWindow(contentRect: NSRect(x: 40, y: 60, width: width, height: height), styleMask: [.titled], backing: .buffered, defer: false)
    win.contentView = web
    win.orderFrontRegardless()
    web.load(URLRequest(url: URL(string: target)!))
    DispatchQueue.main.asyncAfter(deadline: .now() + 40) { print("TIMEOUT"); print("LOGS:", self.logs); NSApp.terminate(nil) }
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) { self.report() }
  }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
    print("NAVFAIL \(e)"); NSApp.terminate(nil)
  }
  func js(_ s: String, _ done: @escaping (Any?) -> Void) {
    web.evaluateJavaScript(s) { r, e in if let e = e { self.logs.append("JSERR \(e)") }; done(r) }
  }
  func snap(_ name: String, _ done: @escaping () -> Void) {
    web.takeSnapshot(with: WKSnapshotConfiguration()) { img, _ in
      if let img = img, let t = img.tiffRepresentation, let r = NSBitmapImageRep(data: t), let p = r.representation(using: .png, properties: [:]) {
        try? p.write(to: URL(fileURLWithPath: "\(prefix)-\(name).png"))
      }
      done()
    }
  }
  func report() {
    let facts = """
    JSON.stringify((()=>{const h=document.querySelector('h1');const t=document.body.innerText;return {ua:navigator.userAgent.replace(/^.*AppleWebKit/,'AppleWebKit').slice(0,60),scrollW:document.documentElement.scrollWidth,clientW:document.documentElement.clientWidth,h1:h&&h.innerText.slice(0,40),h1Size:h&&getComputedStyle(h).fontSize,sections:document.querySelectorAll('main section[id]').length,fontsLoaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((v,i,a)=>a.indexOf(v)===i),broken:['undefined','NaN','[object Object]'].filter(b=>t.includes(b)),containerUnits:CSS.supports('width: 1cqi'),footer:(document.querySelector('footer')||{}).innerText?.includes('built by Caleb')}})())
    """
    js(facts) { r in
      print(r ?? "nil")
      self.snap("top") {
        self.js("(()=>{const o=document.getElementById('outlook');if(!o)return false;window.scrollTo(0,o.getBoundingClientRect().top+scrollY-8);return true})()") { has in
          if (has as? Bool) == true {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { self.snap("outlook") { self.done() } }
          } else { self.done() }
        }
      }
    }
  }
  func done() { print("LOGS:", logs); NSApp.terminate(nil) }
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let d = D()
d.run()
app.run()
