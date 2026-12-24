import SwiftUI

struct WatchRootView: View {
  @StateObject private var face = WatchViewModel()
  @StateObject private var store = WatchCommandStore()
  @State private var page = 0

  var body: some View {
    TabView(selection: $page) {
      ContentView()
        .environmentObject(face)
        .tag(0)
        .onAppear { face.currentState = .idle }

      WatchControlView(store: store)
        .tag(1)
    }
    .tabViewStyle(.page)
    .task {
      _ = WatchConnectivitySync.shared
      await store.refresh()
      await store.loadDiscordNotice()
    }
  }
}