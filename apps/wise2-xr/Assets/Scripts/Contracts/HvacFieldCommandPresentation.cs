using System;
using System.Globalization;

namespace Wise2.XR
{
    // Pure presentation and route helpers: no Unity runtime or credentials required.
    public static class HvacFieldCommandPresentation
    {
        public static string ResolveNodeId(string configuredNodeId)
        {
            return string.IsNullOrWhiteSpace(configuredNodeId) ? "pocket-node-01" : configuredNodeId.Trim();
        }

        public static string BuildLatestUrl(string baseUrl, string nodeId)
        {
            var root = (baseUrl ?? "").TrimEnd('/');
            if (string.IsNullOrWhiteSpace(root)) return "";
            if (!root.EndsWith("/api", StringComparison.OrdinalIgnoreCase)) root += "/api";
            return root + "/v1/hvac/telemetry/" + Uri.EscapeDataString(nodeId ?? "") + "/latest";
        }

        // A value is shown only when it is explicitly a fresh or demo reading.
        // Never convert an unknown/missing/stale channel to zero.
        public static string MeasurementText(string connectionState, double? value, string unit)
        {
            var state = (connectionState ?? "").Trim().ToUpperInvariant();
            if (state != "CONNECTED" && state != "DEMO") return "--";
            if (!value.HasValue || double.IsNaN(value.Value) || double.IsInfinity(value.Value)
                || string.IsNullOrWhiteSpace(unit)) return "--";
            return value.Value.ToString("0.0", CultureInfo.InvariantCulture) + " " + unit.Trim();
        }
    }
}
