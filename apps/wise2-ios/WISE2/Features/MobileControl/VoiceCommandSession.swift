import AVFoundation
import Speech
import SwiftUI

@MainActor
final class VoiceCommandSession: ObservableObject {
  @Published var transcript = ""
  @Published var isListening = false
  @Published var isMuted = false
  @Published var lastReply: String?
  @Published var awaitingConfirm = false
  @Published var pendingConfirmToken: String?
  @Published var errorMessage: String?

  private let client = MobileGatewayClient.shared
  private let synthesizer = AVSpeechSynthesizer()
  private var audioPlayer: AVAudioPlayer?
  private let speechRecognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
  private var recognitionTask: SFSpeechRecognitionTask?
  private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
  private let audioEngine = AVAudioEngine()

  func requestPermissions() async -> Bool {
    let speech = await withCheckedContinuation { continuation in
      SFSpeechRecognizer.requestAuthorization { status in
        continuation.resume(returning: status == .authorized)
      }
    }
    let mic = await withCheckedContinuation { continuation in
      AVAudioSession.sharedInstance().requestRecordPermission { granted in
        continuation.resume(returning: granted)
      }
    }
    return speech && mic
  }

  func startPushToTalk() {
    guard !isListening else { return }
    transcript = ""
    errorMessage = nil
    Task {
      guard await requestPermissions() else {
        errorMessage = "Microphone and speech permissions are required."
        return
      }
      beginRecognition()
    }
  }

  func stopPushToTalk() {
    isListening = false
    recognitionTask?.cancel()
    recognitionTask = nil
    recognitionRequest?.endAudio()
    recognitionRequest = nil
    if audioEngine.isRunning {
      audioEngine.stop()
      audioEngine.inputNode.removeTap(onBus: 0)
    }
  }

  func muteOrUnmute() {
    isMuted.toggle()
    if isMuted {
      synthesizer.stopSpeaking(at: .immediate)
      audioPlayer?.stop()
    }
  }

  func submitTypedFallback() async {
    await sendTranscript(transcript, confirmed: false)
  }

  func confirmPending() async {
    await sendTranscript(transcript, confirmed: true)
  }

  private func sendTranscript(_ text: String, confirmed: Bool) async {
    let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else { return }
    do {
      let response = try await client.voiceCommand(
        transcript: trimmed,
        confirmToken: confirmed ? pendingConfirmToken : nil
      )
      if response.requires_confirm == true {
        awaitingConfirm = true
        pendingConfirmToken = response.confirm_token
        lastReply = response.message ?? "Confirm to continue."
        return
      }
      awaitingConfirm = false
      pendingConfirmToken = nil
      let reply = response.reply_text ?? response.message ?? "Done."
      lastReply = reply
      if !isMuted {
        await speak(reply)
      }
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func speak(_ text: String) async {
    do {
      let data = try await client.ttsAudio(for: text)
      audioPlayer = try AVAudioPlayer(data: data)
      audioPlayer?.play()
    } catch {
      let utterance = AVSpeechUtterance(string: text)
      utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
      utterance.rate = 0.48
      synthesizer.speak(utterance)
    }
  }

  private func beginRecognition() {
    recognitionTask?.cancel()
    recognitionTask = nil

    recognitionRequest = SFSpeechAudioBufferRecognitionRequest()
    guard let recognitionRequest else { return }
    recognitionRequest.shouldReportPartialResults = true

    let inputNode = audioEngine.inputNode
    let format = inputNode.outputFormat(forBus: 0)
    inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
      recognitionRequest.append(buffer)
    }

    audioEngine.prepare()
    do {
      try audioEngine.start()
      isListening = true
    } catch {
      errorMessage = error.localizedDescription
      return
    }

    recognitionTask = speechRecognizer?.recognitionTask(with: recognitionRequest) { [weak self] result, error in
      Task { @MainActor in
        guard let self else { return }
        if let result {
          self.transcript = result.bestTranscription.formattedString
        }
        if error != nil || (result?.isFinal ?? false) {
          self.stopPushToTalk()
        }
      }
    }
  }
}