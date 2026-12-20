import Foundation
import WatchConnectivity

enum WatchBridgeMessageType: String {
  case apiProxy = "api_proxy"
  case syncAuth = "sync_auth"
  case pushStatus = "push_status"
}

@MainActor
final class PhoneWatchConnectivityBridge: NSObject, ObservableObject {
  static let shared = PhoneWatchConnectivityBridge()

  @Published private(set) var isWatchPaired = false
  @Published private(set) var isWatchReachable = false

  private let keychain = KeychainManager()
  private var proxyContinuations: [String: CheckedContinuation<Data, Error>] = [:]

  override private init() {
    super.init()
    if WCSession.isSupported() {
      let session = WCSession.default
      session.delegate = self
      session.activate()
    }
  }

  func publishAuthToWatch() {
    guard WCSession.default.activationState == .activated else { return }
    let payload: [String: Any] = [
      "type": WatchBridgeMessageType.syncAuth.rawValue,
      "baseURL": MobileGatewaySettings.baseURL.absoluteString,
      "requiresRelay": MobileGatewaySettings.preset.requiresWatchRelay,
    ]
    if let token = try? keychain.getToken() {
      var withToken = payload
      withToken["token"] = token
      try? WCSession.default.updateApplicationContext(withToken)
    } else {
      try? WCSession.default.updateApplicationContext(payload)
    }
  }
}

extension PhoneWatchConnectivityBridge: WCSessionDelegate {
  nonisolated func session(
    _ session: WCSession,
    activationDidCompleteWith activationState: WCSessionActivationState,
    error: Error?
  ) {
    Task { @MainActor in
      isWatchPaired = session.isPaired
      isWatchReachable = session.isReachable
      if activationState == .activated {
        publishAuthToWatch()
      }
    }
  }

  nonisolated func sessionDidBecomeInactive(_ session: WCSession) {}
  nonisolated func sessionDidDeactivate(_ session: WCSession) {
    session.activate()
  }

  nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
    Task { @MainActor in
      isWatchReachable = session.isReachable
    }
  }

  nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
    guard message["type"] as? String == WatchBridgeMessageType.apiProxy.rawValue,
          let path = message["path"] as? String,
          let method = message["method"] as? String
    else {
      replyHandler(["error": "unsupported"])
      return
    }

  Task {
      do {
        let bodyData: Data?
        if let encoded = message["bodyBase64"] as? String {
          bodyData = Data(base64Encoded: encoded)
        } else {
          bodyData = message["body"] as? Data
        }
        let (data, status) = try await proxyRequest(path: path, method: method, body: bodyData)
        replyHandler([
          "status": status,
          "data": data.base64EncodedString(),
        ])
      } catch {
        replyHandler([
          "status": 502,
          "error": error.localizedDescription,
        ])
      }
    }
  }

  private func proxyRequest(path: String, method: String, body: Data?) async throws -> (Data, Int) {
    let base = MobileGatewaySettings.baseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    let trimmed = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    guard let url = URL(string: "\(base)/\(trimmed)") else {
      throw MobileGatewayError.network("Invalid relay path")
    }
    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = body
    if let token = try? keychain.getToken() {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse else {
      throw MobileGatewayError.network("Relay failed")
    }
    return (data, http.statusCode)
  }
}