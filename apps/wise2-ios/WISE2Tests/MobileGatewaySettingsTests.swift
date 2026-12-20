import XCTest
@testable import WISE2

final class MobileGatewaySettingsTests: XCTestCase {
  func testTailscalePresetUsesRelay() {
    XCTAssertTrue(MobileGatewayPreset.tailscale.requiresWatchRelay)
    XCTAssertFalse(MobileGatewayPreset.production.requiresWatchRelay)
  }

  func testTailscaleHostDetection() {
    UserDefaults.standard.set(
      MobileGatewayPreset.tailscale.baseURL,
      forKey: MobileGatewaySettings.baseURLKey
    )
    XCTAssertEqual(MobileGatewaySettings.preset, .tailscale)
    UserDefaults.standard.set(
      MobileGatewayPreset.production.baseURL,
      forKey: MobileGatewaySettings.baseURLKey
    )
    XCTAssertEqual(MobileGatewaySettings.preset, .production)
  }
}