// Scene 0.3 — Meta movement lab: a cinematic run through every traversal mechanic, segment by segment.
TC.OutDir = "D:/CSTrailer/frames/s03"; TC.Fps = 60; TC.Duration = 60f; TC.Warmup = 10;
TC.OnBegin = S03.Init;
TC.Tick = S03.Tick;
TC.Begin(false);
EditorApplication.isPaused = false;
return TC.Status + "\n" + TC.Log;
}}
public static class S03
{
    static Counterstance.Meta.ThirdPersonController tpc;
    static Counterstance.Meta.StarterAssetsInputs input;
    static Counterstance.Meta.MovementLabRespawn respawn;
    static UnityEngine.InputSystem.PlayerInput pi;
    static Transform cam;
    static IEnumerator<object> run;
    static Vector3 dir;            // desired world move direction (y ignored); zero = no input
    static float camYaw, camPitch = 12f, camK = 3.5f;
    static bool snap;
    static float now;
    static GameObject anchor;
    static Counterstance.Meta.MetaVitals vitals;

    public static void Init()
    {
        tpc = UnityEngine.Object.FindAnyObjectByType<Counterstance.Meta.ThirdPersonController>();
        input = tpc.GetComponent<Counterstance.Meta.StarterAssetsInputs>();
        respawn = tpc.GetComponent<Counterstance.Meta.MovementLabRespawn>();
        pi = tpc.GetComponent<UnityEngine.InputSystem.PlayerInput>();
        pi.enabled = false;                       // we write StarterAssetsInputs directly (same as the smoke test)
        cam = Camera.main.transform;
        anchor = new GameObject("TrailerAnchor");
        vitals = tpc.GetComponent<Counterstance.Meta.MetaVitals>();
        // runtime-only: show the original Starter Assets playground instead of the generated lab
        var roots = UnityEngine.SceneManagement.SceneManager.GetActiveScene().GetRootGameObjects();
        foreach (var g in roots)
        {
            if (g.name == "Environment") g.SetActive(true);
            if (g.name == "[Generated] Meta Movement Lab") g.SetActive(false);
        }
        Physics.SyncTransforms();
        // runtime-only: undo the lab generator's night restyle (values from the pre-lab commit 417d68c)
        RenderSettings.fogColor = new Color(0.4862745f, 0.69411767f, 0.8117647f);
        RenderSettings.fogDensity = 0.025f;
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Skybox;
        RenderSettings.ambientSkyColor = new Color(0.9386859f, 0.90466136f, 0.84687346f);
        RenderSettings.ambientEquatorColor = new Color(0.114f, 0.125f, 0.133f);
        RenderSettings.ambientGroundColor = new Color(0.047f, 0.043f, 0.035f);
        Camera.main.clearFlags = CameraClearFlags.Skybox;
        foreach (var l in UnityEngine.Object.FindObjectsByType<Light>(FindObjectsInactive.Exclude))
            if (l.type == LightType.Directional) { l.color = new Color(0.972549f, 0.9607843f, 0.8784314f); l.intensity = 1f; }
        DynamicGI.UpdateEnvironment();
        run = Script();
        TC.L("S03 init");
    }

    // ---------- helpers ----------
    static void Teleport(Vector3 pos, float yaw, string sector, string hint)
    {
        anchor.transform.SetPositionAndRotation(pos, Quaternion.Euler(0, yaw, 0));
        respawn.SetCheckpoint(anchor.transform, sector, hint, true);
        respawn.ForceRespawn();
        input.move = Vector2.zero; input.sprint = false; input.jump = false; input.slide = false;
        dir = Vector3.zero;
        snap = true;
        TC.L($"teleport {sector} {pos}");
    }
    static void Cam(float yaw, float pitch = 12f, float k = 3.5f) { camYaw = yaw; camPitch = pitch; camK = k; }
    static Vector3 P => tpc.transform.position;
    static Vector3 Flat(Vector3 v) { v.y = 0; return v; }
    static Vector3 Toward(Vector3 target) => Flat(target - P).normalized;
    static IEnumerable<object> Wait(float s) { float end = now + s; while (now < end) yield return null; }
    static void Jump() => input.JumpInput(true);
    static void Slide() => input.SlideInput(true);
    static void Draw() => input.DrawSheatheInput(true);

    public static void Tick(float t)
    {
        now = t;
        if (run != null && !run.MoveNext()) { run = null; TC.Duration = t; }

        // camera: ease the controller's own camera target toward the requested yaw/pitch
        float cy = (float)TC.Get(tpc, "_cinemachineTargetYaw"), cp = (float)TC.Get(tpc, "_cinemachineTargetPitch");
        float a = snap ? 1f : 1f - Mathf.Exp(-camK / TC.Fps);
        TC.Set(tpc, "_cinemachineTargetYaw", Mathf.LerpAngle(cy, camYaw, a));
        TC.Set(tpc, "_cinemachineTargetPitch", Mathf.Lerp(cp, camPitch, a));
        snap = false;

        // move: convert desired world direction into camera-relative stick input
        if (dir.sqrMagnitude > 0.001f)
        {
            Vector3 f = Flat(cam.forward).normalized, r = Flat(cam.right).normalized;
            input.move = new Vector2(Vector3.Dot(dir, r), Vector3.Dot(dir, f)).normalized;
        }
        else input.move = Vector2.zero;
        input.look = Vector2.zero;
    }

    static IEnumerator<object> Script()
    {
        // ---- 1. Intro: idle, draw the blade, sheathe ----
        Teleport(new Vector3(3, 0.05f, 2), 0, "META", "");
        camYaw = 195f; Cam(195f, 4f);
        foreach (var w in Wait(0.3f)) yield return w;
        Cam(330f, 10f, 1.1f);
        foreach (var w in Wait(0.6f)) yield return w;
        Draw(); TC.L("draw");
        foreach (var w in Wait(1.7f)) yield return w;
        Draw(); TC.L("sheathe");
        foreach (var w in Wait(1.0f)) yield return w;

        // ---- 2. Dash, jump + double jump over the box pair, land and keep running ----
        Teleport(new Vector3(-7, 0.05f, 0), 90, "META", "");
        camYaw = 30f; Cam(30f, 10f, 2.5f);
        foreach (var w in Wait(0.35f)) yield return w;
        dir = Vector3.right; yield return null; yield return null;
        input.sprint = true; TC.L("ground dash");
        while (P.x < 7.4f) { dir = Toward(new Vector3(40, 0, 0)); yield return null; }
        input.sprint = false; Jump(); TC.L($"box jump v={tpc.CurrentPlanarSpeed:F1}");
        foreach (var w in Wait(0.36f)) yield return w;
        Jump(); TC.L("double jump");
        while (!tpc.Grounded || P.x < 12f) { dir = Toward(new Vector3(40, 0, 0)); yield return null; }
        input.sprint = true;
        foreach (var w in Wait(0.8f)) { dir = Toward(new Vector3(40, 0, 0)); yield return w; }
        input.sprint = false; dir = Vector3.zero;
        foreach (var w in Wait(0.5f)) yield return w;

        // ---- 3. Dash into a long slide across the slide plane, slide-jump, air dash ----
        Teleport(new Vector3(13.5f, 0.05f, -3), 0, "META", "");
        camYaw = 325f; Cam(325f, 9f, 2.5f);
        foreach (var w in Wait(0.35f)) yield return w;
        input.sprint = true;
        while (P.z < 5.2f) { dir = Toward(new Vector3(13.5f, 0, 40)); yield return null; }
        input.sprint = false; yield return null; yield return null;
        input.sprint = true; TC.L($"dash z={P.z:F1}");
        foreach (var w in Wait(0.1f)) yield return w;
        Slide(); TC.L("slide buffered");
        float t0 = now;
        Cam(295f, 6f, 1.6f);
        while (P.z < 17.5f && (tpc.IsSliding || now - t0 < 0.6f) && now - t0 < 5f) { dir = Toward(new Vector3(13.5f, 0, 40)); yield return null; }
        TC.L($"slide-jump z={P.z:F1} v={tpc.CurrentPlanarSpeed:F1} sliding={tpc.IsSliding}");
        Jump();
        foreach (var w in Wait(0.35f)) { dir = Toward(new Vector3(18f, 0, 40)); yield return w; }
        input.sprint = true; TC.L("air dash");
        foreach (var w in Wait(0.25f)) { dir = Toward(new Vector3(18f, 0, 40)); yield return w; }
        input.sprint = false;
        while (!tpc.Grounded && now - t0 < 8f) { dir = Toward(new Vector3(18f, 0, 40)); yield return null; }
        TC.L($"landed {P}");
        dir = Vector3.zero;
        foreach (var w in Wait(0.7f)) yield return w;

        // ---- 4. Up the stairs, across the deck, off the edge: double jump, air dash, slide-on-drop ----
        Teleport(new Vector3(15f, 0.05f, 16f), 270, "META", "");
        camYaw = 300f; Cam(300f, 12f, 2.5f);
        foreach (var w in Wait(0.35f)) yield return w;
        input.sprint = true;
        while (P.x > -2.4f && now < 200) { dir = Toward(new Vector3(-30, 0, 16f)); yield return null; }
        TC.L($"deck edge y={P.y:F1}");
        input.sprint = false; Jump();
        foreach (var w in Wait(0.4f)) { dir = Toward(new Vector3(-30, 0, 16f)); yield return w; }
        Jump(); TC.L("double jump off deck");
        Cam(250f, 16f, 2f);
        foreach (var w in Wait(0.35f)) { dir = Toward(new Vector3(-30, 0, 16f)); yield return w; }
        input.sprint = true; TC.L("air dash");
        foreach (var w in Wait(0.25f)) { dir = Toward(new Vector3(-30, 0, 16f)); yield return w; }
        input.sprint = false;
        foreach (var w in Wait(0.1f)) { dir = Toward(new Vector3(-30, 0, 16f)); yield return w; }
        Slide(); TC.L($"slide-on-drop armed pending={tpc.IsAirSlidePending}");
        while (!tpc.Grounded && now < 200) { dir = Toward(new Vector3(-30, 0, 16f)); yield return null; }
        TC.L($"drop landed {P} sliding={tpc.IsSliding}");
        float t1 = now;
        while ((tpc.IsSliding || now - t1 < 0.3f) && now - t1 < 3f) { dir = Toward(new Vector3(-30, 0, 16f)); yield return null; }
        dir = Vector3.zero;
        foreach (var w in Wait(0.4f)) yield return w;

        // ---- 5. Finish: dodge backstep, draw, turn to camera ----
        vitals.RestoreFull();
        Cam(Quaternion.LookRotation(tpc.transform.forward).eulerAngles.y + 150f, 6f, 1.2f);
        foreach (var w in Wait(0.4f)) yield return w;
        input.sprint = true; TC.L("dodge");
        foreach (var w in Wait(0.15f)) yield return w;
        input.sprint = false;
        foreach (var w in Wait(0.6f)) yield return w;
        Draw(); TC.L("final draw");
        foreach (var w in Wait(2.4f)) yield return w;
        TC.L("end");
    }
}
