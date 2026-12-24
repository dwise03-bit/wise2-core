import Foundation

struct MobileStatusResponse: Codable {
  let generatedAt: String
  let pendingApprovals: Int
  let approvals: [MobileApprovalItem]
  let nodes: [MobileNode]
  let gpus: [MobileNode]
  let services: [MobileServiceHealth]

  struct MobileNode: Codable, Identifiable {
    let id: String
    let name: String
    let status: String
    let role: String
    var detail: String?
  }

  struct MobileServiceHealth: Codable, Identifiable {
    var id: String { name }
    let name: String
    let status: String
  }
}

struct MobileApprovalItem: Codable, Identifiable {
  let id: String
  let title: String
  let summary: String
  let command: String
  let intent: String
  let level: Int
  let status: String
  let createdAt: String
  let expiresAt: String
  let source: String
}

struct MobileCommandResponse: Codable {
  let status: String
  let requires_confirm: Bool?
  let approval_level: Int?
  let approval_id: String?
  let confirm_token: String?
  let intent: String?
  let message: String?
  let reply_text: String?
}

struct MobileDiscordChannelsResponse: Codable {
  let guildId: String
  let channels: [MobileDiscordChannel]
}

struct MobileDiscordChannel: Codable, Identifiable {
  let id: String
  let name: String
  let type: Int
  let position: Int
}

struct MobileDiscordMessage: Codable, Identifiable {
  let id: String
  let channelId: String
  let author: String
  let content: String
  let timestamp: String
}

struct VoiceCommandPayload: Encodable {
  let transcript: String
  let source: String
  let speak: Bool
  let voice: String
  let speed: Double
  let confirm_token: String?
}

struct VoiceTtsPayload: Encodable {
  let text: String
  let voice: String
  let speed: Double
}