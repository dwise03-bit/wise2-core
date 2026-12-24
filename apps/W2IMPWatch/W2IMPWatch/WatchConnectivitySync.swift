import Foundation
import WatchConnectivity

final class WatchConnectivitySync: NSObject, ObservableObject {
  static let shared = WatchConnectivitySync()

  @Published var isPhoneReachable = false

  override private init() {
    super.init()
    if WCSession.isSupported() {
      WCSession.default.delegate = self
      WCSession.default.activate()
    }
  }
}

extension WatchConnectivitySync: WCSessionDelegate {
  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
    DispatchQueue.main.async {
      self.isPhoneReachable = session.isReachable
    }
  }

  func sessionReachabilityDidChange(_ session: WCSession) {
    DispatchQueue.main.async {
      self.isPhoneReachable = session.isReachable
    }
  }

  func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
    if let base = applicationContext["baseURL"] as? String {
      UserDefaults.standard.set(base, forKey: WatchGatewaySettings.baseURLKey)
    }
    if let token = applicationContext["token"] as? String {
      UserDefaults.standard.set(token, forKey: WatchGatewaySettings.tokenKey)
    }
    if applicationContext["token"] == nil {
      UserDefaults.standard.removeObject(forKey: WatchGatewaySettings.tokenKey)
    }
  }
}