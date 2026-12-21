#!/usr/bin/env python3
"""Static cross-surface integration checks. Does not replace Unity/device QA."""
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
XR = ROOT / "apps/wise2-xr/Assets"
WEB = ROOT / "apps/website/app"
ANDROID = "{http://schemas.android.com/apk/res/android}"


def source(path):
    return path.read_text(encoding="utf-8")


class FieldCommandHandoff(unittest.TestCase):
    def test_manifest_context_routes(self):
        xml = ET.parse(XR / "Plugins/Android/AndroidManifest.xml")
        routes = {el.get(ANDROID + "host") for el in xml.findall(".//data")
                  if el.get(ANDROID + "scheme") == "wise2"}
        self.assertTrue({"digital-twin", "wise-defense-training", "field-command"} <= routes)

    def test_native_allowlist_and_context_only(self):
        config = source(XR / "Scripts/Wise2Config.cs")
        router = source(XR / "Scripts/QuestDeepLinkRouter.cs")
        self.assertIn('FieldCommandRoute = "field-command"', config)
        self.assertIn("Wise2Config.FieldCommandRoute", router)
        self.assertIn("runtime.OpenFieldCommand();", router)
        for boundary in ("uri.Query", "uri.Fragment", "uri.UserInfo", "uri.IsDefaultPort", "uri.AbsolutePath"):
            self.assertIn(boundary, router)
        self.assertNotIn("{rawUrl}", router)

    def test_browser_handoff_and_return(self):
        page = source(WEB / "quest/page.tsx")
        dashboard = source(WEB / "fieldtech-command/page.tsx")
        self.assertIn('href="/quest?surface=field-command"', dashboard)
        self.assertIn("searchParams?.surface === 'field-command'", page)
        self.assertIn("intent://field-command#Intent;scheme=wise2;package=com.wise2.xrcommandcenter;end", page)
        self.assertIn("href={isFieldCommand ? FIELD_COMMAND_INTENT : QUEST_INTENT}", page)
        self.assertIn('href="/fieldtech-command"', page)
        self.assertIn("intent://digital-twin#Intent", page)

    def test_dashboard_does_not_misrepresent_simulation(self):
        dashboard = source(WEB / "fieldtech-command/page.tsx")
        self.assertIn("DEMO · SIMULATED", dashboard)
        self.assertIn("Live GPS feed unavailable", dashboard)
        self.assertIn("Preview mode. Numbers", dashboard)
        self.assertNotIn("🟢 LIVE", dashboard)
        self.assertNotIn("Interactive map loading...", dashboard)
        self.assertNotIn("flex-1 overflow-y-auto", dashboard)

    def test_dispatch_read_only_tenant_boundary(self):
        client = source(XR / "Scripts/Services/ContractorOsApiClient.cs")
        controller = source(ROOT / "packages/api/src/revenue-os/service-jobs/service-jobs.controller.ts")
        self.assertIn('app.setGlobalPrefix(\'api\')', source(ROOT / "packages/api/src/main.ts"))
        self.assertIn("@UseGuards(JwtAuthGuard, TenantGuard)", controller)
        self.assertIn("@Get('today-jobs')", controller)
        self.assertIn('UnityWebRequest.Get(root + "/revenue-os/service-jobs/today-jobs")', client)
        self.assertIn('baseUrl + "/api"', client)
        self.assertIn('request.SetRequestHeader("Authorization", $"Bearer {token}")', client)
        self.assertIn('SetUnavailable("SIGN IN REQUIRED")', client)
        self.assertIn('TodaysJobs = Array.Empty<ContractorJob>();', client)
        self.assertNotIn("demo-job-01", client)
        self.assertNotIn("UnityWebRequest.Post", client)
        self.assertNotIn("UnityWebRequest.Put", client)

    def test_room_switch_and_shared_telemetry(self):
        runtime = source(XR / "Scripts/XRCommandCenterRuntime.cs")
        self.assertIn("SetFieldCommandMode(fieldCommandRequested);", runtime)
        self.assertIn("fieldRoom.SetActive(active);", runtime)
        self.assertIn("defaultRoom.SetActive(!active);", runtime)
        self.assertIn("CommonUsages.secondaryButton", runtime)
        self.assertIn("pressed && !fieldToggleWasPressed", runtime)
        self.assertIn("UpdateDispatchStation();", runtime)
        for idx, name, field in [(0, "LOW SIDE", "suctionPressure"), (1, "HIGH SIDE", "dischargePressure"), (2, "SUPERHEAT", "superheat"), (3, "SUBCOOLING", "subcooling")]:
            self.assertIn(f'SetHvacGauge({idx}, "{name}", status, reading?.{field});', runtime)
        self.assertIn('fieldGaugeLabels[index].text = $"{title}\\n{value}";', runtime)
        self.assertIn("VOICE NOT CONNECTED", runtime)
        self.assertIn("BUSINESS RADAR\\nNOT CONNECTED", runtime)
        self.assertIn("NO CURRENT JOB DATA", runtime)
        self.assertNotIn("82% CONFIDENCE", runtime)

    def test_original_surfaces_retained(self):
        runtime = source(XR / "Scripts/XRCommandCenterRuntime.cs")
        for method in ("PollSoundLabsAudio", "OpenDigitalTwin", "OpenWiseDefenseTraining", "CreateImmersiveEnvironment"):
            self.assertRegex(runtime, re.escape(method) + r"\(")


if __name__ == "__main__":
    unittest.main(verbosity=2)
