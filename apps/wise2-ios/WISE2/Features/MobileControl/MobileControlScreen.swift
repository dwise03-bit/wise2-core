import SwiftUI

struct MobileControlScreen: View {
  @StateObject private var store = MobileControlStore()
  @StateObject private var voice = VoiceCommandSession()
  @State private var typedCommand = ""
  @State private var selectedChannelId: String?

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 20) {
        header
        statusSection
        quickActions
        approvalsSection
        voiceSection
        discordSection
        typedCommandSection
        if let error = store.errorMessage ?? voice.errorMessage {
          Text(error)
            .font(.caption)
            .foregroundColor(.wise2Danger)
        }
      }
      .padding()
    }
    .background(Color.wise2Background.ignoresSafeArea())
    .navigationTitle("WISE² Control")
    .task {
      await store.refresh()
      await store.loadDiscord()
    }
    .refreshable {
      await store.refresh()
      await store.loadDiscord()
    }
  }

  private var header: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text("Operator Gateway")
        .font(.caption.weight(.bold))
        .foregroundColor(.wise2Primary)
      Text(MobileGatewaySettings.baseURL.absoluteString)
        .font(.caption2)
        .foregroundColor(.wise2TextMuted)
        .textSelection(.enabled)
    }
  }

  private var statusSection: some View {
    Group {
      if store.isLoading && store.status == nil {
        ProgressView("Loading status…")
      } else if let status = store.status {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
          metric("Pending", "\(status.pendingApprovals)")
          metric("Nodes", "\(status.nodes.count)")
          metric("GPUs", "\(status.gpus.count)")
          metric("Services", "\(status.services.count)")
        }
      }
    }
  }

  private var quickActions: some View {
    VStack(alignment: .leading, spacing: 8) {
      Text("Quick actions")
        .font(.headline)
      HStack {
        quickButton("System Status", command: "status")
        quickButton("Nodes/GPUs", command: "show nodes and gpus")
      }
      HStack {
        quickButton("Restart ops", command: "restart ops")
        quickButton("Hermes health", command: "hermes health")
      }
    }
  }

  private func quickButton(_ title: String, command: String) -> some View {
    Button(title) {
      Task { await store.quickCommand(command) }
    }
    .buttonStyle(.bordered)
    .tint(.wise2Primary)
  }

  private var approvalsSection: some View {
    VStack(alignment: .leading, spacing: 8) {
      Text("Approvals")
        .font(.headline)
      if let approvals = store.status?.approvals, !approvals.isEmpty {
        ForEach(approvals) { item in
          VStack(alignment: .leading, spacing: 6) {
            Text(item.title)
              .font(.subheadline.weight(.semibold))
            Text("Level \(item.level) · \(item.intent)")
              .font(.caption)
              .foregroundColor(.wise2TextSecondary)
            HStack {
              Button("Approve") { Task { await store.decide(item, approve: true) } }
                .buttonStyle(.borderedProminent)
                .tint(.wise2Success)
              Button("Reject") { Task { await store.decide(item, approve: false) } }
                .buttonStyle(.bordered)
            }
          }
          .padding(10)
          .background(Color.wise2Surface)
          .cornerRadius(8)
        }
      } else {
        Text("No pending approvals")
          .foregroundColor(.wise2TextSecondary)
          .font(.caption)
      }
    }
  }

  private var voiceSection: some View {
    VStack(alignment: .leading, spacing: 10) {
      Text("Voice (push-to-talk)")
        .font(.headline)
      Text(voice.transcript.isEmpty ? "Hold talk while speaking…" : voice.transcript)
        .font(.body)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(Color.wise2Surface)
        .cornerRadius(8)
      HStack {
        Button(voice.isListening ? "Release" : "Talk") {
          if voice.isListening {
            voice.stopPushToTalk()
          } else {
            voice.startPushToTalk()
          }
        }
        .buttonStyle(.borderedProminent)
        Button(voice.isMuted ? "Unmute" : "Mute") {
          voice.muteOrUnmute()
        }
        .buttonStyle(.bordered)
      }
      if voice.awaitingConfirm {
        Button("Confirm voice action") {
          Task { await voice.confirmPending() }
        }
        .buttonStyle(.borderedProminent)
        .tint(.wise2Warning)
      }
      if let reply = voice.lastReply {
        Text(reply)
          .font(.caption)
          .foregroundColor(.wise2TextSecondary)
      }
    }
  }

  private var discordSection: some View {
    VStack(alignment: .leading, spacing: 8) {
      Text("Discord")
        .font(.headline)
      if let bridge = store.discordBridgeMessage {
        Text(bridge)
          .font(.caption)
          .foregroundColor(.wise2TextSecondary)
      } else {
        Picker("Channel", selection: $selectedChannelId) {
          Text("Select channel").tag(Optional<String>.none)
          ForEach(store.discordChannels) { channel in
            Text("#\(channel.name)").tag(Optional(channel.id))
          }
        }
        .onChange(of: selectedChannelId) { _, value in
          guard let value else { return }
          Task { await store.loadMessages(channelId: value) }
        }
        ForEach(store.discordMessages.prefix(8)) { msg in
          VStack(alignment: .leading, spacing: 2) {
            Text(msg.author)
              .font(.caption.weight(.semibold))
            Text(msg.content)
              .font(.caption)
          }
        }
      }
    }
  }

  private var typedCommandSection: some View {
    VStack(alignment: .leading, spacing: 8) {
      Text("Typed command")
        .font(.headline)
      TextField("Command", text: $typedCommand)
        .textFieldStyle(.roundedBorder)
      Button("Send") {
        Task {
          await store.quickCommand(typedCommand)
          typedCommand = ""
        }
      }
      .buttonStyle(.borderedProminent)
    }
  }

  private func metric(_ title: String, _ value: String) -> some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(title)
        .font(.caption)
        .foregroundColor(.wise2TextSecondary)
      Text(value)
        .font(.title3.bold())
        .foregroundColor(.wise2TextPrimary)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(10)
    .background(Color.wise2Surface)
    .cornerRadius(8)
  }
}