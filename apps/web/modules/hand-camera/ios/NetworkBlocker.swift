import Foundation

/// Keeps the app offline. MediaPipe reports usage to Google
/// (https://play.googleapis.com/log) and has no setting to turn that off, so
/// requests are refused here, before any connection is opened.
///
/// Release builds refuse every http(s) request: no part of the app needs one.
/// Debug builds refuse only outside hosts MediaPipe knows, because React Native
/// loads its code from the development server.
final class NetworkBlocker: URLProtocol {
  private static let lock = NSLock()
  private static var installed = false
  private static var hosts: [String] = []

  /// Hosts that were refused, one entry per request.
  static var blockedHosts: [String] {
    lock.lock()
    defer { lock.unlock() }
    return hosts
  }

  /// Call before MediaPipe is first used. Safe to call again.
  static func install() {
    lock.lock()
    defer { lock.unlock() }
    guard !installed else { return }
    installed = true
    URLProtocol.registerClass(NetworkBlocker.self)
    // registerClass only covers URLSession.shared. Sessions made from a
    // configuration need the blocker in that configuration's protocol list.
    addToConfigurations(NSSelectorFromString("defaultSessionConfiguration"))
    addToConfigurations(NSSelectorFromString("ephemeralSessionConfiguration"))
  }

  private static func addToConfigurations(_ selector: Selector) {
    guard let method = class_getClassMethod(URLSessionConfiguration.self, selector) else { return }
    typealias Getter = @convention(c) (AnyObject, Selector) -> URLSessionConfiguration
    let original = unsafeBitCast(method_getImplementation(method), to: Getter.self)
    let replacement: @convention(block) (AnyObject) -> URLSessionConfiguration = { target in
      let configuration = original(target, selector)
      configuration.protocolClasses = [NetworkBlocker.self] + (configuration.protocolClasses ?? [])
      return configuration
    }
    method_setImplementation(method, imp_implementationWithBlock(replacement))
  }

  private static func isBlocked(_ url: URL?) -> Bool {
    guard let url, let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else {
      return false
    }
    #if DEBUG
    let host = url.host?.lowercased() ?? ""
    return ["googleapis.com", "google.com", "huggingface.co"].contains { host == $0 || host.hasSuffix("." + $0) }
    #else
    return true
    #endif
  }

  override class func canInit(with request: URLRequest) -> Bool {
    isBlocked(request.url)
  }

  override class func canonicalRequest(for request: URLRequest) -> URLRequest {
    request
  }

  override func startLoading() {
    Self.lock.lock()
    Self.hosts.append(request.url?.host ?? "unknown")
    Self.lock.unlock()
    client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
  }

  override func stopLoading() {}
}
