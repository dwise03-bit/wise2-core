import Foundation
import SwiftUI

@MainActor
final class WatchCommandStore: ObservableObject {
  @Published var status: WatchMobileStatus?
  @Published var lastMessage: String?
  @Published var pendingConfirmToken: String?
  @Published var awaitingConfirm = false
  @Published var voiceTranscript = ""
  @Published var discordNotice: String?

  private let client = WatchGatewayClient.shared

  func refresh() async {
    do {
      status = try await client.get("/mobile/status")
    } catch {
      lastMessage = error.localizedDescription
    }
  }

  func quickCommand(_ text: String) async {
    struct Body: Encodable {
      let command: String
      let source: String
    }
    do {
      let response: WatchCommandResponse = try await client.post(
        path: "/mobile/command",
        body: Body(command: text, source: "watch-ultra-3")
      )
      handle(response)
      await refresh()
    } catch {
      lastMessage = error.localizedDescription
    }
  }

  func submitVoice(confirmed: Bool) async {
    struct Body: Encodable {
      let transcript: String
      let source: String
      let speak: Bool
      let voice: String
      let speed: Double
      let confirm_token: String?
    }
    let trimmed = voiceTranscript.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else { return }
    do {
      let response: WatchCommandResponse = try await client.post(
        path: "/voice/command",
        body: Body(
          transcript: trimmed,
          source: "watch-ultra-3",
          speak: true,
          voice: "am_michael",
          speed: 1.0,
          confirm_token: confirmed ? pendingConfirmToken : nil
        )
      )
      handle(response)
    } catch {
      lastMessage = error.localizedDescription
    }
  }

  func approvalDecision(id: String, approve: Bool) async {
    struct Body: Encodable {
      let decision: String
    }
    let _: WatchCommandResponse? = try? await client.post(
      path: "/mobile/approvals/\(id)/decision",
      body: Body(decision: approve ? "approve" : "reject")
    )
    await refresh()
  }

  func loadDiscordNotice() async {
    do {
      struct Channels: Codable { let channels: [Channel]; struct Channel: Codable { let id: String } }
      let _: Channels = try await client.get("/mobile/discord/channels")
      discordNotice = nil
    } catch let error as NSError where error.code == 501 {
      discordNotice = error.localizedDescription
    } catch {
      discordNotice = nil
    }
  }

  private func handle(_ response: WatchCommandResponse) {
    if response.requires_confirm == true {
      awaitingConfirm = true
      pendingConfirmToken = response.confirm_token
      lastMessage = response.message
      return
    }
    awaitingConfirm = false
    pendingConfirmToken = nil
    lastMessage = response.reply_text ?? response.message
  }
}