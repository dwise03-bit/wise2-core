import Foundation

enum MobileGatewayError: LocalizedError {
  case unauthorized
  case discordBridgeNotConfigured
  case network(String)

  var errorDescription: String? {
    switch self {
    case .unauthorized: return "Sign in required"
    case .discordBridgeNotConfigured: return "Discord bridge not configured yet"
    case .network(let message): return message
    }
  }
}

protocol MobileGatewayTransport {
  func data(for request: URLRequest) async throws -> (Data, URLResponse)
}

extension URLSession: MobileGatewayTransport {
  func data(for request: URLRequest) async throws -> (Data, URLResponse) {
    try await data(for: request, delegate: nil)
  }
}

actor MobileGatewayClient {
  static let shared = MobileGatewayClient()

  private let transport: MobileGatewayTransport
  private let keychain = KeychainManager()

  init(transport: MobileGatewayTransport = URLSession.shared) {
    self.transport = transport
  }

  func status() async throws -> MobileStatusResponse {
    try await get("/mobile/status")
  }

  func command(_ text: String, confirmToken: String? = nil) async throws -> MobileCommandResponse {
    struct Body: Encodable {
      let command: String
      let source: String
      let confirm_token: String?
    }
    return try await post(
      "/mobile/command",
      body: Body(command: text, source: "ios", confirm_token: confirmToken)
    )
  }

  func voiceCommand(
    transcript: String,
    confirmToken: String? = nil
  ) async throws -> MobileCommandResponse {
    return try await post(
      "/voice/command",
      body: VoiceCommandPayload(
        transcript: transcript,
        source: "ios",
        speak: true,
        voice: "am_michael",
        speed: 1.0,
        confirm_token: confirmToken
      )
    )
  }

  func decideApproval(id: String, decision: String, note: String? = nil) async throws -> MobileCommandResponse {
    struct Body: Encodable {
      let decision: String
      let note: String?
    }
    return try await post(
      "/mobile/approvals/\(id)/decision",
      body: Body(decision: decision, note: note)
    )
  }

  func discordChannels() async throws -> MobileDiscordChannelsResponse {
    try await get("/mobile/discord/channels")
  }

  func discordMessages(channelId: String) async throws -> [MobileDiscordMessage] {
    try await get("/mobile/discord/messages?channelId=\(channelId)")
  }

  func postDiscord(channelId: String, content: String, confirmToken: String?) async throws -> MobileDiscordMessage {
    struct Body: Encodable {
      let channelId: String
      let content: String
    }
    _ = confirmToken
    return try await post("/mobile/discord/messages", body: Body(channelId: channelId, content: content))
  }

  func ttsAudio(for text: String) async throws -> Data {
    let request = try await authorizedRequest(
      path: "/voice/tts",
      method: "POST",
      body: VoiceTtsPayload(text: text, voice: "am_michael", speed: 1.0)
    )
    let (data, response) = try await transport.data(for: request)
    guard let http = response as? HTTPURLResponse else {
      throw MobileGatewayError.network("Invalid response")
    }
    guard (200...299).contains(http.statusCode) else {
      throw MobileGatewayError.network("TTS unavailable (\(http.statusCode))")
    }
    return data
  }

  private func get<T: Decodable>(_ path: String) async throws -> T {
    let request = try await authorizedRequest(path: path, method: "GET", body: Optional<String>.none)
    return try await perform(request)
  }

  private func post<T: Encodable, R: Decodable>(_ path: String, body: T) async throws -> R {
    let request = try await authorizedRequest(path: path, method: "POST", body: body)
    return try await perform(request)
  }

  private func authorizedRequest<T: Encodable>(
    path: String,
    method: String,
    body: T?
  ) async throws -> URLRequest {
    var request = URLRequest(url: Self.url(for: path))
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    if let body {
      request.httpBody = try JSONEncoder().encode(body)
    }
    if let token = try? keychain.getToken() {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    return request
  }

  private static func url(for path: String) -> URL {
    var base = MobileGatewaySettings.baseURL.absoluteString
    if base.hasSuffix("/") { base.removeLast() }
    let trimmed = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    guard let url = URL(string: "\(base)/\(trimmed)") else {
      return MobileGatewaySettings.baseURL
    }
    return url
  }

  private func perform<T: Decodable>(_ request: URLRequest) async throws -> T {
    let (data, response) = try await transport.data(for: request)
    guard let http = response as? HTTPURLResponse else {
      throw MobileGatewayError.network("Invalid response")
    }
    if http.statusCode == 401 {
      throw MobileGatewayError.unauthorized
    }
    if http.statusCode == 501,
       let payload = try? JSONDecoder().decode(DiscordBridgeError.self, from: data),
       payload.code == "discord_bridge_not_configured"
    {
      throw MobileGatewayError.discordBridgeNotConfigured
    }
    guard (200...299).contains(http.statusCode) else {
      let snippet = String(data: data, encoding: .utf8) ?? ""
      throw MobileGatewayError.network("HTTP \(http.statusCode) \(snippet.prefix(120))")
    }
    return try JSONDecoder().decode(T.self, from: data)
  }
}

private struct DiscordBridgeError: Decodable {
  let code: String?
  let message: String?
}