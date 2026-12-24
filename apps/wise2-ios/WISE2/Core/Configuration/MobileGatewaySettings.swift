import Foundation

enum MobileGatewayPreset: String, CaseIterable, Identifiable {
  case production
  case tailscale

  var id: String { rawValue }

  var baseURL: String {
    switch self {
    case .production:
      return "https://api.wise2.net/api/v1"
    case .tailscale:
      return "https://wise2.tail44396d.ts.net:3010/api/v1"
    }
  }

  var displayName: String {
    switch self {
    case .production:
      return "Public API (api.wise2.net)"
    case .tailscale:
      return "Tailscale VPS (relay on Watch)"
    }
  }

  var requiresWatchRelay: Bool {
    self == .tailscale
  }
}

enum MobileGatewaySettings {
  static let baseURLKey = "API_BASE_URL"
  static let watchRelayKey = "MOBILE_USE_WATCH_RELAY"

  static var baseURL: URL {
    let raw = UserDefaults.standard.string(forKey: baseURLKey)
      ?? MobileGatewayPreset.production.baseURL
    return URL(string: raw) ?? URL(string: MobileGatewayPreset.production.baseURL)!
  }

  static var preset: MobileGatewayPreset {
    let current = baseURL.absoluteString
    if current.contains("tail44396d.ts.net") {
      return .tailscale
    }
    return .production
  }

  static func apply(_ preset: MobileGatewayPreset) {
    UserDefaults.standard.set(preset.baseURL, forKey: baseURLKey)
  }
}