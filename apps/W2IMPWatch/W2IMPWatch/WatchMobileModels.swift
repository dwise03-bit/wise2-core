import Foundation

struct WatchMobileStatus: Codable {
  let pendingApprovals: Int
  let approvals: [WatchApproval]

  enum CodingKeys: String, CodingKey {
    case pendingApprovals
    case approvals
  }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: CodingKeys.self)
    pendingApprovals = try container.decode(Int.self, forKey: .pendingApprovals)
    approvals = try container.decodeIfPresent([WatchApproval].self, forKey: .approvals) ?? []
  }

  struct WatchApproval: Codable, Identifiable {
    let id: String
    let title: String
    let level: Int
    let intent: String
  }
}

struct WatchCommandResponse: Codable {
  let status: String
  let requires_confirm: Bool?
  let confirm_token: String?
  let approval_level: Int?
  let message: String?
  let reply_text: String?
}