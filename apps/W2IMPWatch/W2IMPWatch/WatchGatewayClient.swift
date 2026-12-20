import Foundation
import WatchConnectivity

enum WatchGatewaySettings {
  static let baseURLKey = "API_BASE_URL"
  static let tokenKey = "WISE2_AUTH_TOKEN"

  static var baseURL: URL {
    let raw = UserDefaults.standard.string(forKey: baseURLKey)
      ?? "https://api.wise2.net/api/v1"
    return URL(string: raw) ?? URL(string: "https://api.wise2.net/api/v1")!
  }

  static var requiresRelay: Bool {
    baseURL.absoluteString.contains("tail44396d.ts.net")
  }

  static var bearerToken: String? {
    UserDefaults.standard.string(forKey: tokenKey)
  }
}

final class WatchGatewayClient {
  static let shared = WatchGatewayClient()

  func get<T: Decodable>(_ path: String) async throws -> T {
    let data = try await request(path: path, method: "GET", body: nil)
    return try JSONDecoder().decode(T.self, from: data)
  }

  func post<T: Encodable, R: Decodable>(path: String, body: T) async throws -> R {
    let encoded = try JSONEncoder().encode(body)
    let data = try await request(path: path, method: "POST", body: encoded)
    return try JSONDecoder().decode(R.self, from: data)
  }

  private func request(path: String, method: String, body: Data?) async throws -> Data {
    if WatchGatewaySettings.requiresRelay {
      do {
        return try await relayViaPhone(path: path, method: method, body: body)
      } catch {
        if WatchGatewaySettings.bearerToken != nil {
          return try await directHTTPS(
            path: path,
            method: method,
            body: body,
            forceProduction: true
          )
        }
        throw error
      }
    }
    return try await directHTTPS(path: path, method: method, body: body, forceProduction: false)
  }

  private func directHTTPS(
    path: String,
    method: String,
    body: Data?,
    forceProduction: Bool
  ) async throws -> Data {
    let baseURL = forceProduction
      ? URL(string: "https://api.wise2.net/api/v1")!
      : WatchGatewaySettings.baseURL
    let base = baseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    let trimmed = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    guard let url = URL(string: "\(base)/\(trimmed)") else {
      throw URLError(.badURL)
    }
    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = body
    if let token = WatchGatewaySettings.bearerToken {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse else {
      throw URLError(.badServerResponse)
    }
    if http.statusCode == 501 {
      throw NSError(domain: "WatchGateway", code: 501, userInfo: [NSLocalizedDescriptionKey: "Discord bridge not configured yet"])
    }
    guard (200...299).contains(http.statusCode) else {
      throw URLError(.badServerResponse)
    }
    return data
  }

  private func relayViaPhone(path: String, method: String, body: Data?) async throws -> Data {
    guard WCSession.default.activationState == .activated else {
      throw URLError(.notConnectedToInternet)
    }
    return try await withCheckedThrowingContinuation { continuation in
      var message: [String: Any] = [
        "type": "api_proxy",
        "path": path,
        "method": method,
      ]
      if let body {
        message["bodyBase64"] = body.base64EncodedString()
      }
      WCSession.default.sendMessage(message, replyHandler: { reply in
        if let status = reply["status"] as? Int, !(200...299).contains(status) {
          let error = reply["error"] as? String ?? "Relay failed"
          continuation.resume(throwing: NSError(domain: "WatchRelay", code: status, userInfo: [NSLocalizedDescriptionKey: error]))
          return
        }
        if let encoded = reply["data"] as? String, let data = Data(base64Encoded: encoded) {
          continuation.resume(returning: data)
        } else {
          continuation.resume(throwing: URLError(.cannotDecodeContentData))
        }
      }, errorHandler: { error in
        continuation.resume(throwing: error)
      })
    }
  }
}