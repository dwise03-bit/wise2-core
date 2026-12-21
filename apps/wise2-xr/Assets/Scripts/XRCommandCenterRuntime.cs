using UnityEngine;
using System.Collections;
using System.Collections.Generic;
using UnityEngine.XR;

namespace Wise2.XR
{
    public sealed class XRCommandCenterRuntime : MonoBehaviour
    {
        private const int HvacStationIndex = 0;
        private const int SoundLabsStationIndex = 4;
        private static string HvacNodeId => HvacFieldCommandPresentation.ResolveNodeId(
            System.Environment.GetEnvironmentVariable("WISE2_XR_HVAC_NODE_ID"));

        private Vector3 worldOffset;
        private readonly string[] stations = { "HVAC", "CRM", "CLOUD", "AI AGENTS", "SOUND LABS", "COMMS", "DIGITAL TWIN" };
        private readonly string[] states = { "SIMULATION", "SIMULATION", "NO DATA", "SIMULATION", "SIMULATION", "NOT CONNECTED", "READY TO LINK" };
        private readonly List<TextMesh> stationLabels = new List<TextMesh>();
        private readonly List<Renderer> stationRenderers = new List<Renderer>();
        private readonly List<Transform> worldOrnaments = new List<Transform>();
        private Wise2HvacApiClient hvacClient;
        private TextMesh hvacWorldHeader;
        private TextMesh hvacAssessment;
        private readonly TextMesh[] hvacGaugeLabels = new TextMesh[4];
        private ContractorOsApiClient contractorOsClient;
        private SoundLabsApiClient soundLabsClient;
        private bool digitalTwinRequested;
        private bool wiseDefenseTrainingRequested;
        private bool fieldCommandRequested;
        private bool fieldToggleWasPressed;
        private GameObject defaultRoom;
        private GameObject defaultHud;
        private GameObject fieldRoom;
        private TextMesh fieldTelemetryState;
        private TextMesh fieldDispatchState;
        private TextMesh fieldDispatchJobs;
        private readonly TextMesh[] fieldGaugeLabels = new TextMesh[4];

        private void Start()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(.18f, .22f, .2f);
            CreateKeyLight();
            CreateCamera();
            var view = Camera.main;
            if (view != null)
            {
                var forward = Vector3.ProjectOnPlane(view.transform.forward, Vector3.up).normalized;
                if (forward.sqrMagnitude < .01f) forward = Vector3.forward;
                // Place the command center in front of the headset.  XR cameras look
                // down local -Z; the old offset put the HVAC room at the near clip
                // plane and left the main panels effectively unreadable.
                worldOffset = view.transform.position + forward * 2.6f - new Vector3(0f, 1.45f, 0f);
                CreateClientHud(view.transform);
            }
            hvacClient = new Wise2HvacApiClient(Wise2Config.ApiBaseUrl, HvacNodeId, new OfflineDemoServices());
            contractorOsClient = new ContractorOsApiClient(Wise2Config.ApiBaseUrl);
            soundLabsClient = new SoundLabsApiClient(Wise2Config.SoundLabsBridgeUrl, new OfflineSoundLabsDemo());
            // CreateSoundLabsStation()/InitializeAudioMixer() (spatial mixer console,
            // hand-gesture faders) are not implemented yet — the SOUND LABS entry in
            // CreateStations() below gets real status via PollSoundLabsAudio() only.
            defaultRoom = new GameObject("WISE² existing command world");
            CreateFloor(); CreateImmersiveEnvironment(); CreateCore(); CreateStations(); CreateHvacWorld(); CreateVoiceMarker();
            CreateFieldRoom();
            SetFieldCommandMode(fieldCommandRequested);
            UpdateHvacStation();
            UpdateDispatchStation();
            StartCoroutine(PollHvacTelemetry());
            StartCoroutine(PollContractorOs());
            StartCoroutine(PollSoundLabsAudio());
        }

        private void Update()
        {
            for (var i = 0; i < worldOrnaments.Count; i++)
                if (defaultRoom == null || defaultRoom.activeSelf)
                    worldOrnaments[i].Rotate(Vector3.up, (8f + i * 2f) * Time.deltaTime, Space.Self);

            // Right-hand secondary button switches between existing and field rooms.
            var right = InputDevices.GetDeviceAtXRNode(XRNode.RightHand);
            var pressed = right.TryGetFeatureValue(CommonUsages.secondaryButton, out var down) && down;
            if (pressed && !fieldToggleWasPressed && fieldRoom != null)
                SetFieldCommandMode(!fieldRoom.activeSelf);
            fieldToggleWasPressed = pressed;
        }

        private IEnumerator PollContractorOs()
        {
            var wait = new WaitForSeconds(20f);
            while (true)
            {
                yield return contractorOsClient.Refresh();
                UpdateDispatchStation();
                yield return wait;
            }
        }

        private IEnumerator PollSoundLabsAudio()
        {
            var wait = new WaitForSeconds(10f);
            while (true)
            {
                yield return soundLabsClient.Refresh();
                if (stationLabels.Count > SoundLabsStationIndex)
                {
                    var snapshot = soundLabsClient.Latest;
                    var state = SoundLabsStateMapper.StatusLabel(snapshot.ParsedState);
                    stationLabels[SoundLabsStationIndex].text = $"SOUND LABS\n{state}\n{snapshot.reason}";
                    stationRenderers[SoundLabsStationIndex].material.color =
                        snapshot.ParsedState == AudioConnectionState.OfflineDemo
                            ? new Color(.02f, .09f, .055f)
                            : new Color(.12f, .38f, .08f);
                }
                yield return wait;
            }
        }

        private IEnumerator PollHvacTelemetry()
        {
            var wait = new WaitForSeconds(15f);
            while (true)
            {
                yield return hvacClient.Refresh();
                UpdateHvacStation();
                yield return wait;
            }
        }

        private void UpdateHvacStation()
        {
            if (hvacClient == null || stationLabels.Count <= HvacStationIndex) return;

            var snapshot = hvacClient.Latest;
            var state = snapshot.ParsedState;

            var status = HvacStateMapper.StatusLabel(state);
            var hasUsableReading = state == HvacConnectionState.Connected || state == HvacConnectionState.Demo;
            var reading = hasUsableReading ? snapshot.reading : null;
            var readings = HvacStateMapper.ReadingSummary(reading);
            var body = string.IsNullOrEmpty(readings) ? "NO CURRENT READINGS" : readings;
            stationLabels[HvacStationIndex].text = $"HVAC\n{status}\n{body}";
            stationRenderers[HvacStationIndex].material.color = HvacStationColor(state);

            // Both the station tile and the spatial gauges consume the same snapshot.
            // Explicitly remove old numbers after a degraded/no-telemetry response.
            if (hvacWorldHeader != null)
                hvacWorldHeader.text = $"WISE² HVAC SOLUTIONS  ·  {status}\nNODE: {snapshot.nodeId}";
            SetHvacGauge(0, "LOW SIDE", status, reading?.suctionPressure);
            SetHvacGauge(1, "HIGH SIDE", status, reading?.dischargePressure);
            SetHvacGauge(2, "SUPERHEAT", status, reading?.superheat);
            SetHvacGauge(3, "SUBCOOLING", status, reading?.subcooling);
            if (fieldTelemetryState != null)
            {
                fieldTelemetryState.text = $"{status}  |  NODE {FieldText(snapshot.nodeId, 22)}";
                fieldTelemetryState.color = state == HvacConnectionState.Connected
                    ? new Color(.25f, .9f, 1f) : new Color(1f, .76f, .30f);
            }
            if (hvacAssessment != null)
                hvacAssessment.text = state == HvacConnectionState.Connected
                    ? "FIELD DIAGNOSTICS\nMEASUREMENTS ONLY  ·  NO AUTOMATED ASSESSMENT"
                    : state == HvacConnectionState.Demo
                        ? "DEMO DATA\nNOT FOR EQUIPMENT DIAGNOSIS"
                        : "TELEMETRY UNAVAILABLE\nCHECK AUTHENTICATION AND NODE CONNECTION";
        }

        private void SetHvacGauge(int index, string title, string status, HvacMeasurement measurement)
        {
            var value = HvacFieldCommandPresentation.MeasurementText(status, measurement?.value, measurement?.unit);
            if (hvacGaugeLabels[index] != null)
                hvacGaugeLabels[index].text = $"{title}\n{value}\n{status}";
            if (fieldGaugeLabels[index] != null)
                fieldGaugeLabels[index].text = $"{title}\n{value}";
        }

        private static Color HvacStationColor(HvacConnectionState state)
        {
            switch (state)
            {
                case HvacConnectionState.Connected: return new Color(.12f, .38f, .08f);
                case HvacConnectionState.Demo: return new Color(.02f, .09f, .055f);
                default: return new Color(.12f, .09f, .02f);
            }
        }

        private Vector3 Place(Vector3 position) => position + worldOffset;

        private void CreateClientHud(Transform cameraTransform)
        {
            var hud = GameObject.CreatePrimitive(PrimitiveType.Cube);
            hud.name = "SOUND LABS CLIENT HUD";
            defaultHud = hud;
            hud.transform.SetParent(cameraTransform, false);
            // Unity camera forward is negative local Z; keep the client HUD in front of the headset.
            hud.transform.localPosition = new Vector3(0f, .05f, -3.2f);
            hud.transform.localRotation = Quaternion.identity;
            hud.transform.localScale = new Vector3(2.4f, 1.05f, .04f);
            Destroy(hud.GetComponent<Collider>());
            hud.GetComponent<Renderer>().material = Material(new Color(.015f, .08f, .045f));
            Label(hud.transform, "WISE² COMMAND WORLD\nLIVE SIMULATION · QUEST READY", new Vector3(0f, 0f, -.03f), .1f);
        }

        public void OpenDigitalTwin()
        {
            digitalTwinRequested = true;
            wiseDefenseTrainingRequested = false;
            SetFieldCommandMode(false);
            if (stationLabels.Count == 0) return;

            var index = stations.Length - 1;
            stationLabels[index].text = "DIGITAL TWIN\nSESSION LINKED\nOPENED FROM WISE2.NET";
            stationRenderers[index].material.color = new Color(.12f, .38f, .08f);
            Debug.Log("WISE² XR: Digital Twin context opened from wise2.net.");
        }

        public void OpenWiseDefenseTraining()
        {
            wiseDefenseTrainingRequested = true;
            digitalTwinRequested = false;
            SetFieldCommandMode(false);
            if (stationLabels.Count == 0) return;

            var index = stations.Length - 1;
            stationLabels[index].text = "WISE DEFENSE\nVR TRAINING\nTIMER LINK READY";
            stationRenderers[index].material.color = new Color(.18f, .42f, .08f);
            Debug.Log("WISE² XR: Wise Defense training context opened from wisedefensellc.com.");
        }

        private static void CreateCamera()
        {
            var cameraObject = Camera.main != null ? Camera.main.gameObject : new GameObject("XR Main Camera");
            cameraObject.tag = "MainCamera";
            var camera = cameraObject.GetComponent<Camera>() ?? cameraObject.AddComponent<Camera>();
            camera.stereoTargetEye = StereoTargetEyeMask.Both;
            camera.cullingMask = ~0;
            camera.enabled = true;
            camera.allowHDR = false;
            camera.allowMSAA = true;
            camera.enabled = true;
            camera.cullingMask = -1;
            camera.depth = 0f;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(.005f, .012f, .02f);
            camera.fieldOfView = 70f;
            camera.nearClipPlane = .05f;
            camera.farClipPlane = 100f;

            // Follow the headset pose. Without a driver the OpenXR camera renders
            // from a fixed transform and ignores head movement.
            if (cameraObject.GetComponent<UnityEngine.InputSystem.XR.TrackedPoseDriver>() == null)
            {
                var driver = cameraObject.AddComponent<UnityEngine.InputSystem.XR.TrackedPoseDriver>();
                driver.trackingType = UnityEngine.InputSystem.XR.TrackedPoseDriver.TrackingType.RotationAndPosition;
                driver.updateType = UnityEngine.InputSystem.XR.TrackedPoseDriver.UpdateType.UpdateAndBeforeRender;

                var posAction = new UnityEngine.InputSystem.InputAction(
                    "XRHeadPosition", UnityEngine.InputSystem.InputActionType.Value, "<XRHMD>/centerEyePosition");
                var rotAction = new UnityEngine.InputSystem.InputAction(
                    "XRHeadRotation", UnityEngine.InputSystem.InputActionType.Value, "<XRHMD>/centerEyeRotation");
                posAction.Enable();
                rotAction.Enable();
                driver.positionInput = new UnityEngine.InputSystem.InputActionProperty(posAction);
                driver.rotationInput = new UnityEngine.InputSystem.InputActionProperty(rotAction);
            }

        }

        private void CreateFloor()
        {
            var floor = GameObject.CreatePrimitive(PrimitiveType.Plane); floor.name = "MR reference floor"; floor.transform.position = Place(Vector3.zero); floor.transform.localScale = Vector3.one * 4f;
            Destroy(floor.GetComponent<Collider>());
            floor.GetComponent<Renderer>().material = Material(new Color(.01f, .025f, .018f));
            floor.transform.SetParent(defaultRoom.transform, true);
        }

        private void CreateImmersiveEnvironment()
        {
            var platform = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            platform.name = "WISE² holographic command platform";
            platform.transform.SetParent(defaultRoom.transform, true);
            platform.transform.position = Place(new Vector3(0f, .03f, 3.2f));
            platform.transform.localScale = new Vector3(2.9f, .06f, 2.9f);
            Destroy(platform.GetComponent<Collider>());
            platform.GetComponent<Renderer>().material = Material(new Color(.01f, .08f, .06f));
            for (var i = 0; i < 3; i++)
            {
                var ring = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                ring.name = "Holographic navigation ring " + i;
                ring.transform.SetParent(defaultRoom.transform, true);
                ring.transform.position = Place(new Vector3(0f, .10f + i * .04f, 3.2f));
                ring.transform.localScale = new Vector3(2.2f - i * .55f, .015f, 2.2f - i * .55f);
                Destroy(ring.GetComponent<Collider>());
                ring.GetComponent<Renderer>().material = Material(new Color(.02f, .28f + i * .12f, .42f));
                worldOrnaments.Add(ring.transform);
            }
            for (var i = 0; i < 8; i++)
            {
                var angle = i * 45f * Mathf.Deg2Rad;
                var tower = GameObject.CreatePrimitive(PrimitiveType.Cube);
                tower.name = "Command world landmark " + i;
                tower.transform.SetParent(defaultRoom.transform, true);
                tower.transform.position = Place(new Vector3(Mathf.Cos(angle) * 4.1f, .65f + (i % 3) * .22f, 3.2f + Mathf.Sin(angle) * 4.1f));
                tower.transform.localScale = new Vector3(.28f, 1.3f + (i % 3) * .45f, .28f);
                Destroy(tower.GetComponent<Collider>());
                tower.GetComponent<Renderer>().material = Material(new Color(.02f, .12f + (i % 2) * .06f, .18f + (i % 3) * .05f));
                worldOrnaments.Add(tower.transform);
            }
        }

        private void CreateCore()
        {
            var core = GameObject.CreatePrimitive(PrimitiveType.Sphere); core.name = "W² AI CORE"; core.transform.position = Place(new Vector3(0f, 1.65f, 1.8f)); core.transform.localScale = Vector3.one * .42f;
            core.transform.SetParent(defaultRoom.transform, true);
            Destroy(core.GetComponent<Collider>());
            core.GetComponent<Renderer>().material = Material(new Color(.15f, .8f, .08f)); Label(core.transform, "W²\nAI CORE\nREADY · VOICE ONLINE", new Vector3(0f, -.62f, 0f), .12f);
        }

        private void CreateStations()
        {
            for (var i = 0; i < stations.Length; i++)
            {
                var panel = GameObject.CreatePrimitive(PrimitiveType.Cube); panel.name = stations[i]; var row = i / 3; var col = i % 3;
                var depth = 1.7f + row * .65f;
                panel.transform.position = Place(new Vector3((col - 1) * 2.05f, 1.65f - row * 1.05f, depth)); panel.transform.localScale = new Vector3(1.45f, .72f, .08f);
                panel.transform.SetParent(defaultRoom.transform, true);
                var renderer = panel.GetComponent<Renderer>();
                renderer.material = Material(new Color(.02f, .09f, .055f));
                stationRenderers.Add(renderer);
                stationLabels.Add(Label(panel.transform, stations[i] + "\n" + states[i] + "\nSELECT TO OPEN", new Vector3(0f, -.02f, -.02f), .075f));
            }

            if (wiseDefenseTrainingRequested) OpenWiseDefenseTraining();
            else if (digitalTwinRequested) OpenDigitalTwin();
        }

        private void CreateVoiceMarker()
        {
            var voice = new GameObject("WISE² AI Voice"); voice.transform.SetParent(defaultRoom.transform, true); voice.transform.position = Place(new Vector3(0f, .35f, 1.7f)); Label(voice.transform, "WISE² AI VOICE\nSAY: OPEN HVAC  ·  OPEN CRM  ·  SHOW JOBS  ·  GO HOME", Vector3.zero, .10f);
        }

        private void CreateHvacWorld()
        {
            var room = new GameObject("WISE² HVAC DIAGNOSTIC WORLD");
            room.transform.position = Place(new Vector3(0f, 0f, 4.6f));
            room.transform.SetParent(defaultRoom.transform, true);

            var header = GameObject.CreatePrimitive(PrimitiveType.Cube);
            header.name = "HVAC telemetry header";
            header.transform.SetParent(room.transform);
            header.transform.localPosition = new Vector3(0f, 2.45f, 0f);
            header.transform.localScale = new Vector3(5.8f, .08f, .08f);
            header.GetComponent<Renderer>().material = Material(new Color(.05f, .9f, .45f));
            hvacWorldHeader = Label(room.transform, "WISE² HVAC SOLUTIONS  ·  AWAITING TELEMETRY", new Vector3(0f, 2.27f, -.08f), .10f);

            hvacGaugeLabels[0] = CreateGauge(room.transform, "LOW SIDE", new Vector3(-2.1f, 1.6f, 0f), new Color(0f, .69f, 1f));
            hvacGaugeLabels[1] = CreateGauge(room.transform, "HIGH SIDE", new Vector3(-.7f, 1.6f, 0f), new Color(1f, .34f, .13f));
            hvacGaugeLabels[2] = CreateGauge(room.transform, "SUPERHEAT", new Vector3(.7f, 1.6f, 0f), new Color(0f, .9f, .46f));
            hvacGaugeLabels[3] = CreateGauge(room.transform, "SUBCOOLING", new Vector3(2.1f, 1.6f, 0f), new Color(.85f, .68f, .12f));

            var assessment = GameObject.CreatePrimitive(PrimitiveType.Cube);
            assessment.name = "IMP assessment panel";
            assessment.transform.SetParent(room.transform);
            assessment.transform.localPosition = new Vector3(0f, .35f, .02f);
            assessment.transform.localScale = new Vector3(4.8f, .85f, .06f);
            assessment.GetComponent<Renderer>().material = Material(new Color(.025f, .10f, .07f));
            hvacAssessment = Label(room.transform, "FIELD DIAGNOSTICS\nAWAITING TELEMETRY", new Vector3(0f, .35f, -.04f), .085f);
        }

        private TextMesh CreateGauge(Transform parent, string title, Vector3 position, Color color)
        {
            var gauge = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            gauge.name = "HVAC digital gauge";
            gauge.transform.SetParent(parent);
            gauge.transform.localPosition = position;
            gauge.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
            gauge.transform.localScale = new Vector3(.75f, .05f, .75f);
            gauge.GetComponent<Renderer>().material = Material(new Color(.015f, .04f, .035f));
            var ring = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            ring.transform.SetParent(parent);
            ring.transform.localPosition = position + new Vector3(0f, 0f, -.05f);
            ring.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
            ring.transform.localScale = new Vector3(.43f, .02f, .43f);
            ring.GetComponent<Renderer>().material = Material(color);
            // A sibling label avoids inheriting the rotated/scaled cylinder transform.
            return Label(parent, title + "\n--", position + new Vector3(0f, 0f, -.08f), .075f);
        }

        public void OpenFieldCommand()
        {
            digitalTwinRequested = false;
            wiseDefenseTrainingRequested = false;
            SetFieldCommandMode(true);
        }

        private void SetFieldCommandMode(bool active)
        {
            fieldCommandRequested = active;
            if (fieldRoom == null) return; // Cold-start handoff is applied by Start.
            if (active && !fieldRoom.activeSelf) PositionFieldRoom();
            fieldRoom.SetActive(active);
            if (defaultRoom != null) defaultRoom.SetActive(!active);
            if (defaultHud != null) defaultHud.SetActive(!active);
        }

        private void PositionFieldRoom()
        {
            var view = Camera.main;
            if (view == null) return;
            var heading = Vector3.ProjectOnPlane(view.transform.forward, Vector3.up).normalized;
            if (heading.sqrMagnitude < .01f) heading = Vector3.forward;
            fieldRoom.transform.position = view.transform.position + heading * 3.2f;
            fieldRoom.transform.rotation = Quaternion.LookRotation(heading, Vector3.up);
        }

        private void CreateFieldRoom()
        {
            fieldRoom = new GameObject("WISE² FIELD OPERATIONS COMMAND");
            fieldRoom.SetActive(false);
            PositionFieldRoom();
            var root = fieldRoom.transform;
            var navy = new Color(.025f, .065f, .11f);
            var cyan = new Color(.08f, .70f, .95f);
            var slate = new Color(.08f, .14f, .22f);
            FieldPanel(root, "Field command backdrop", Vector3.zero, new Vector3(3.82f, 1.90f, .05f), navy);
            FieldPanel(root, "Accent", new Vector3(0f, .90f, -.04f), new Vector3(3.82f, .02f, .01f), cyan);
            FieldLabel(root, "WISE²  |  FIELD OPERATIONS COMMAND", new Vector3(0f, .75f, -.08f), .079f, cyan);

            FieldPanel(root, "Dispatch panel", new Vector3(-1.31f, -.03f, -.04f), new Vector3(1.08f, 1.40f, .035f), slate);
            FieldLabel(root, "TODAY'S WORK ORDERS", new Vector3(-1.31f, .54f, -.10f), .045f, cyan);
            fieldDispatchState = FieldLabel(root, "AWAITING DISPATCH", new Vector3(-1.31f, .37f, -.10f), .035f, Color.white);
            fieldDispatchJobs = FieldLabel(root, "NO CURRENT JOB DATA", new Vector3(-1.31f, -.12f, -.10f), .038f, Color.white);

            FieldPanel(root, "HVAC panel", new Vector3(0f, -.03f, -.04f), new Vector3(1.46f, 1.40f, .035f), slate);
            FieldLabel(root, "HVAC INSTRUMENTATION", new Vector3(0f, .54f, -.10f), .050f, cyan);
            fieldTelemetryState = FieldLabel(root, "AWAITING TELEMETRY", new Vector3(0f, .37f, -.10f), .036f, Color.white);
            var names = new[] { "LOW SIDE", "HIGH SIDE", "SUPERHEAT", "SUBCOOLING" };
            for (var index = 0; index < names.Length; index++)
            {
                var x = index % 2 == 0 ? -.35f : .35f;
                var y = index < 2 ? .08f : -.39f;
                FieldPanel(root, names[index] + " readout", new Vector3(x, y, -.075f), new Vector3(.65f, .40f, .015f), navy);
                fieldGaugeLabels[index] = FieldLabel(root, names[index] + "\n--", new Vector3(x, y, -.12f), .045f, Color.white);
            }

            FieldPanel(root, "AI panel", new Vector3(1.31f, -.03f, -.04f), new Vector3(1.08f, 1.40f, .035f), slate);
            FieldLabel(root, "REA / HERMES", new Vector3(1.31f, .54f, -.10f), .053f, cyan);
            FieldLabel(root, "VOICE NOT CONNECTED\nNo microphone session", new Vector3(1.31f, .22f, -.10f), .041f, Color.white);
            FieldLabel(root, "BUSINESS RADAR\nNOT CONNECTED", new Vector3(1.31f, -.27f, -.10f), .043f, Color.white);

            FieldLabel(root, "READ-ONLY  |  B: SWITCH COMMAND ROOM", new Vector3(0f, -.80f, -.10f), .042f, cyan);
        }

        private static void FieldPanel(Transform parent, string name, Vector3 position, Vector3 size, Color color)
        {
            var obj = GameObject.CreatePrimitive(PrimitiveType.Cube);
            obj.name = name;
            obj.transform.SetParent(parent, false);
            obj.transform.localPosition = position;
            obj.transform.localScale = size;
            Destroy(obj.GetComponent<Collider>());
            obj.GetComponent<Renderer>().material = Material(color);
        }

        private static TextMesh FieldLabel(Transform parent, string value, Vector3 position, float size, Color color)
        {
            var label = Label(parent, value, position, size);
            label.richText = false;
            label.color = color;
            return label;
        }

        private static string FieldText(string value, int max)
        {
            if (string.IsNullOrWhiteSpace(value)) return "UNSPECIFIED";
            var text = value.Replace('<', ' ').Replace('>', ' ').Replace('\n', ' ').Replace('\r', ' ').Trim();
            return text.Length > max ? text.Substring(0, max - 1) + "…" : text;
        }

        private void UpdateDispatchStation()
        {
            if (contractorOsClient == null) return;
            var connected = !contractorOsClient.IsDemo;
            var jobs = contractorOsClient.TodaysJobs;
            var firstJob = connected && jobs.Count > 0 ? jobs[0] : null;
            var status = contractorOsClient.Status;
            var body = !connected ? "NO CURRENT JOB DATA" : firstJob == null
                ? "NO JOBS TODAY" : FieldText(firstJob.title, 26) + "\n" + FieldText(firstJob.status, 18);
            if (stationLabels.Count > 1)
            {
                stationLabels[1].text = $"CONTRACTOR OS\n{status}\n{body}";
                stationRenderers[1].material.color = connected ? new Color(.12f, .38f, .08f) : new Color(.12f, .09f, .02f);
            }
            if (fieldDispatchState == null || fieldDispatchJobs == null) return;
            fieldDispatchState.text = connected ? $"CONNECTED · {jobs.Count} TODAY" : status.Replace(" · ", "\n");
            fieldDispatchState.color = connected ? new Color(.25f, .9f, 1f) : new Color(1f, .76f, .30f);
            var lines = new List<string>();
            if (!connected) lines.Add("NO CURRENT JOB DATA");
            else if (jobs.Count == 0) lines.Add("NO JOBS TODAY");
            else
            {
                for (var index = 0; index < Mathf.Min(3, jobs.Count); index++)
                {
                    lines.Add(FieldText(jobs[index].title, 23));
                    lines.Add(FieldText(jobs[index].status, 18));
                }
                if (jobs.Count > 3) lines.Add($"+ {jobs.Count - 3} MORE");
            }
            fieldDispatchJobs.text = string.Join("\n", lines);
        }

        private static TextMesh Label(Transform parent, string value, Vector3 position, float size)
        {
            var obj = new GameObject("Label"); obj.transform.SetParent(parent); obj.transform.localPosition = position; obj.transform.localRotation = Quaternion.identity;
            var text = obj.AddComponent<TextMesh>(); text.text = value; text.fontSize = 64; text.characterSize = size * .72f; text.anchor = TextAnchor.MiddleCenter; text.alignment = TextAlignment.Center; text.color = new Color(.72f, 1f, .4f); text.richText = false;
            var font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf") ?? Resources.GetBuiltinResource<Font>("Arial.ttf");
            if (font != null)
            {
                text.font = font;
                var renderer = obj.GetComponent<MeshRenderer>();
                if (renderer != null) renderer.sharedMaterial = font.material;
            }
            return text;
        }

        private static void CreateKeyLight()
        {
            var existing = FindFirstObjectByType<Light>();
            if (existing != null && existing.type == LightType.Directional) return;
            var obj = new GameObject("WISE² Key Light");
            obj.transform.rotation = Quaternion.Euler(52f, -34f, 0f);
            var light = obj.AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = new Color(.85f, 1f, .9f);
            light.intensity = 1.15f;
            light.shadows = LightShadows.None;
        }

        #if false // Sound Labs audio integration is disabled until its service is wired into the Quest build.
        #endif

        private static Material templateMaterial;

        private static Material Material(Color color)
        {
            if (templateMaterial == null)
            {
                // Shader.Find is unreliable in player builds; the default material
                // on a runtime primitive is always included, so clone that shader.
                var probe = GameObject.CreatePrimitive(PrimitiveType.Quad);
                var probeRenderer = probe.GetComponent<Renderer>();
                var source = probeRenderer != null ? probeRenderer.sharedMaterial : null;
                var shader = source != null ? source.shader : null;
                shader = shader
                    ?? Shader.Find("Universal Render Pipeline/Lit")
                    ?? Shader.Find("Standard")
                    ?? Shader.Find("Legacy Shaders/Diffuse")
                    ?? Shader.Find("Sprites/Default");
                templateMaterial = new Material(shader);
                Destroy(probe);
            }

            return new Material(templateMaterial) { color = color };
        }
    }
}
