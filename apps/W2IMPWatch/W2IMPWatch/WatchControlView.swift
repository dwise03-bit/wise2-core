import SwiftUI

struct WatchControlView: View {
  @ObservedObject var store: WatchCommandStore
  @State private var typedCommand = ""

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 10) {
        if let status = store.status {
          Text("Pending \(status.pendingApprovals)")
            .font(.caption2)
        }

        HStack {
          Button("Status") { Task { await store.quickCommand("status") } }
          Button("Nodes") { Task { await store.quickCommand("show nodes and gpus") } }
        }

        if let approvals = store.status?.approvals, !approvals.isEmpty {
          ForEach(approvals.prefix(3)) { item in
            VStack(alignment: .leading, spacing: 4) {
              Text(item.title)
                .font(.caption2)
                .lineLimit(2)
              HStack {
                Button("OK") { Task { await store.approvalDecision(id: item.id, approve: true) } }
                Button("No") { Task { await store.approvalDecision(id: item.id, approve: false) } }
              }
            }
          }
        }

        TextField("Dictation", text: $store.voiceTranscript)
          .textInputAutocapitalization(.never)

        HStack {
          Button("Mute") {
            store.voiceTranscript = ""
          }
          Button("Send") { Task { await store.submitVoice(confirmed: false) } }
        }

        if store.awaitingConfirm {
          Button("Confirm") {
            Task { await store.submitVoice(confirmed: true) }
          }
          .foregroundColor(.orange)
        }

        TextField("Type", text: $typedCommand)
        Button("Run typed") {
          Task {
            await store.quickCommand(typedCommand)
            typedCommand = ""
          }
        }

        if let discord = store.discordNotice {
          Text(discord)
            .font(.caption2)
            .foregroundColor(.secondary)
        }

        if let message = store.lastMessage {
          Text(message)
            .font(.caption2)
            .foregroundColor(.green)
        }
      }
    }
  }
}