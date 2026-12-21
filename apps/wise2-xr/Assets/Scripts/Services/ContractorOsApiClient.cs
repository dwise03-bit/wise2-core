using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;

namespace Wise2.XR
{
    [Serializable] public sealed class ContractorJob { public string id, title, status, technician, customerName, scheduledAt, scheduledStart; }
    [Serializable] internal sealed class ContractorJobList { public ContractorJob[] jobs; }

    // Read-only tenant-scoped dispatch adapter. Never synthesize a job on failure.
    public sealed class ContractorOsApiClient
    {
        private readonly string baseUrl;
        private readonly Func<string> tokenProvider;
        public IReadOnlyList<ContractorJob> TodaysJobs { get; private set; } = Array.Empty<ContractorJob>();
        public bool IsDemo { get; private set; } = true;
        public string Status { get; private set; } = "AWAITING DISPATCH";
        public ContractorOsApiClient(string url, Func<string> token = null)
        {
            baseUrl = (url ?? "").TrimEnd('/');
            tokenProvider = token ?? (() => Environment.GetEnvironmentVariable("WISE2_XR_TOKEN"));
        }

        public IEnumerator Refresh()
        {
            if (string.IsNullOrWhiteSpace(baseUrl)) { SetUnavailable("NO API URL"); yield break; }
            var token = tokenProvider?.Invoke();
            if (string.IsNullOrWhiteSpace(token)) { SetUnavailable("SIGN IN REQUIRED"); yield break; }
            var root = baseUrl.EndsWith("/api", StringComparison.OrdinalIgnoreCase) ? baseUrl : baseUrl + "/api";
            using (var request = UnityWebRequest.Get(root + "/revenue-os/service-jobs/today-jobs"))
            {
                request.timeout = 8;
                request.SetRequestHeader("Authorization", $"Bearer {token}");
                yield return request.SendWebRequest();
                if (request.result != UnityWebRequest.Result.Success)
                {
                    SetUnavailable(request.responseCode == 401 || request.responseCode == 403
                        ? "SIGN IN REQUIRED" : "NETWORK UNAVAILABLE");
                    yield break;
                }
                ContractorJobList parsed = null;
                try
                {
                    var text = request.downloadHandler.text.Trim();
                    if (text.StartsWith("[")) text = "{\"jobs\":" + text + "}";
                    parsed = JsonUtility.FromJson<ContractorJobList>(text);
                }
                catch (Exception) { /* Do not log raw job/customer data. */ }
                if (parsed?.jobs == null)
                {
                    SetUnavailable("INVALID JOB RESPONSE");
                    yield break;
                }
                var jobs = new List<ContractorJob>();
                foreach (var job in parsed.jobs)
                {
                    if (job == null || string.IsNullOrWhiteSpace(job.id))
                    {
                        SetUnavailable("INVALID JOB RESPONSE");
                        yield break;
                    }
                    jobs.Add(job);
                }
                TodaysJobs = jobs;
                IsDemo = false;
                Status = "DISPATCH CONNECTED";
            }
        }

        private void SetUnavailable(string reason)
        {
            IsDemo = true; // Legacy flag: no verified job data is available.
            Status = "OFFLINE · " + reason;
            TodaysJobs = Array.Empty<ContractorJob>();
        }
    }
}
