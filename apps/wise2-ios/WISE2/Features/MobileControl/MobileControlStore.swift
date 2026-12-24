import Foundation

@MainActor
final class MobileControlStore: ObservableObject {
  @Published private(set) var status: MobileStatusResponse?
  @Published private(set) var isLoading = false
  @Published private(set) var errorMessage: String?
  @Published private(set) var lastCommand: MobileCommandResponse?

  @Published var discordChannels: [MobileDiscordChannel] = []
  @Published var discordMessages: [MobileDiscordMessage] = []
  @Published var discordBridgeMessage: String?

  private let client = MobileGatewayClient.shared
  private let authorizer: SensitiveActionAuthorizing

  init(authorizer: SensitiveActionAuthorizing = SensitiveActionAuthorizer()) {
    self.authorizer = authorizer
  }

  func refresh() async {
    isLoading = true
    errorMessage = nil
    defer { isLoading = false }
    do {
      status = try await client.status()
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func quickCommand(_ command: String) async {
    do {
      lastCommand = try await client.command(command)
      await refresh()
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func decide(_ approval: MobileApprovalItem, approve: Bool) async {
    let level = approval.level
    if approve && level >= 2 {
      let ok = await authorizer.authorize(
        reason: "Approve Level \(level) WISE² action: \(approval.intent)"
      )
      guard ok else {
        errorMessage = "Face ID required for Level \(level) approvals."
        return
      }
    }
    do {
      _ = try await client.decideApproval(
        id: approval.id,
        decision: approve ? "approve" : "reject"
      )
      await refresh()
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func loadDiscord() async {
    discordBridgeMessage = nil
    do {
      let response = try await client.discordChannels()
      discordChannels = response.channels
    } catch let error as MobileGatewayError {
      if case .discordBridgeNotConfigured = error {
        discordBridgeMessage = "Discord bridge not configured yet"
      } else {
        discordBridgeMessage = error.localizedDescription
      }
      discordChannels = []
    } catch {
      discordBridgeMessage = error.localizedDescription
    }
  }

  func loadMessages(channelId: String) async {
    do {
      discordMessages = try await client.discordMessages(channelId: channelId)
    } catch {
      discordMessages = []
      errorMessage = error.localizedDescription
    }
  }
}