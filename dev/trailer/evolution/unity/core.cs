// ===== Trailer recorder core (appended after a scene script's Execute() body) =====
// Injected into the live Editor via `unity command eval_file`. Nothing here is written to the project:
// it adds temporary virtual input devices, hooks the PlayerLoop, and captures each frame with
// Time.captureFramerate so the output is a perfectly smooth fixed-rate image sequence.
public static class TC
{
    public static string OutDir;
    public static int Fps = 60;
    public static float Duration = 30f;
    public static int Warmup = 30;
    public static int Frame;
    public static bool Running;
    public static bool Capture = true;
    public static System.Action<float> Tick;
    public static System.Action OnBegin;
    public static string Status = "idle";
    public static string Log = "";

    public static UnityEngine.InputSystem.Keyboard Kb;
    public static UnityEngine.InputSystem.Mouse Ms;
    public static UnityEngine.InputSystem.Gamepad Gp;
    public static HashSet<UnityEngine.InputSystem.Key> Held = new HashSet<UnityEngine.InputSystem.Key>();
    public static Vector2 LookVel;          // mouse delta in pixels per second
    public static bool Lmb, Rmb;
    public static Vector2 LStick, RStick;
    public static HashSet<UnityEngine.InputSystem.LowLevel.GamepadButton> GpHeld =
        new HashSet<UnityEngine.InputSystem.LowLevel.GamepadButton>();

    static readonly List<UnityEngine.InputSystem.InputDevice> s_Disabled = new List<UnityEngine.InputSystem.InputDevice>();
    static UnityEngine.LowLevel.PlayerLoopSystem s_OrigLoop;
    static UnityEngine.InputSystem.InputSettings.BackgroundBehavior s_OrigBg;
    static UnityEngine.InputSystem.InputSettings.EditorInputBehaviorInPlayMode s_OrigEd;
    static bool s_Hooked;

    public static float T => (Frame - Warmup) / (float)Fps;

    public static void L(string s) { Log += $"[{T:F2}] {s}\n"; Publish(); }

    static void Publish()
    {
        System.AppDomain.CurrentDomain.SetData("trailer_status", Status);
        System.AppDomain.CurrentDomain.SetData("trailer_frame", Frame - Warmup);
        System.AppDomain.CurrentDomain.SetData("trailer_log", Log);
    }

    public static void Begin(bool gamepad)
    {
        Frame = 0; Log = ""; Held.Clear(); GpHeld.Clear(); LookVel = Vector2.zero; LStick = RStick = Vector2.zero;
        Lmb = Rmb = false;
        if (Capture) System.IO.Directory.CreateDirectory(OutDir);

        var settings = UnityEngine.InputSystem.InputSystem.settings;
        s_OrigBg = settings.backgroundBehavior;
        s_OrigEd = settings.editorInputBehaviorInPlayMode;
        settings.backgroundBehavior = UnityEngine.InputSystem.InputSettings.BackgroundBehavior.IgnoreFocus;
        settings.editorInputBehaviorInPlayMode =
            UnityEngine.InputSystem.InputSettings.EditorInputBehaviorInPlayMode.AllDeviceInputAlwaysGoesToGameView;

        // Disable the real keyboard/mouse/gamepads so stray desk input can't ruin a take.
        foreach (var d in UnityEngine.InputSystem.InputSystem.devices.ToArray())
        {
            if ((d is UnityEngine.InputSystem.Keyboard || d is UnityEngine.InputSystem.Pointer ||
                 d is UnityEngine.InputSystem.Gamepad) && d.enabled)
            {
                UnityEngine.InputSystem.InputSystem.DisableDevice(d);
                s_Disabled.Add(d);
            }
        }
        Kb = UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Keyboard>("TrailerKeyboard");
        Ms = UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Mouse>("TrailerMouse");
        if (gamepad) Gp = UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Gamepad>("TrailerGamepad");

        foreach (var pi in UnityEngine.Object.FindObjectsByType<UnityEngine.InputSystem.PlayerInput>(FindObjectsInactive.Exclude))
        {
            try
            {
                if (gamepad) pi.SwitchCurrentControlScheme(Gp);
                else pi.SwitchCurrentControlScheme(Kb, Ms);
                L($"PlayerInput '{pi.name}' scheme={pi.currentControlScheme}");
            }
            catch (System.Exception e) { L("scheme switch failed: " + e.Message); }
        }

        Time.captureFramerate = Fps;
        HookLoop();
        EditorApplication.playModeStateChanged -= OnPlayMode;
        EditorApplication.playModeStateChanged += OnPlayMode;
        Running = true; Status = "running";
        OnBegin?.Invoke();
        Publish();
    }

    static void OnPlayMode(PlayModeStateChange c)
    {
        if (c == PlayModeStateChange.ExitingPlayMode) Stop("stopped (play mode exit)");
    }

    static void HookLoop()
    {
        if (s_Hooked) return;
        s_OrigLoop = UnityEngine.LowLevel.PlayerLoop.GetCurrentPlayerLoop();
        var root = s_OrigLoop;
        var subs = root.subSystemList.ToArray();
        for (int i = 0; i < subs.Length; i++)
        {
            if (subs[i].type != typeof(UnityEngine.PlayerLoop.Update)) continue;
            var list = subs[i].subSystemList.ToList();
            list.Insert(0, new UnityEngine.LowLevel.PlayerLoopSystem { type = typeof(TC), updateDelegate = Step });
            subs[i].subSystemList = list.ToArray();
        }
        root.subSystemList = subs;
        UnityEngine.LowLevel.PlayerLoop.SetPlayerLoop(root);
        s_Hooked = true;
    }

    static void Step()
    {
        if (!Running) return;
        try
        {
            if (Frame >= Warmup) Tick?.Invoke(T);
            Push();
            if (Capture && Frame >= Warmup)
                ScreenCapture.CaptureScreenshot($"{OutDir}/f_{Frame - Warmup:D5}.png");
            Frame++;
            if (Frame % 30 == 0) Publish();
            if (T >= Duration) Stop("done");
        }
        catch (System.Exception e) { L("ERROR " + e); Stop("error"); }
    }

    static void Push()
    {
        UnityEngine.InputSystem.InputSystem.QueueStateEvent(Kb,
            new UnityEngine.InputSystem.LowLevel.KeyboardState(Held.ToArray()));
        var ms = new UnityEngine.InputSystem.LowLevel.MouseState
        {
            position = new Vector2(960, 540),
            delta = LookVel / Fps,
        };
        ms = ms.WithButton(UnityEngine.InputSystem.LowLevel.MouseButton.Left, Lmb)
               .WithButton(UnityEngine.InputSystem.LowLevel.MouseButton.Right, Rmb);
        UnityEngine.InputSystem.InputSystem.QueueStateEvent(Ms, ms);
        if (Gp != null)
        {
            var gs = new UnityEngine.InputSystem.LowLevel.GamepadState { leftStick = LStick, rightStick = RStick };
            foreach (var b in GpHeld) gs = gs.WithButton(b, true);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(Gp, gs);
        }
    }

    public static void Stop(string why)
    {
        if (!Running && Status != "running") { return; }
        Running = false;
        Time.captureFramerate = 0;
        if (s_Hooked) { UnityEngine.LowLevel.PlayerLoop.SetPlayerLoop(s_OrigLoop); s_Hooked = false; }
        foreach (var d in new UnityEngine.InputSystem.InputDevice[] { Kb, Ms, Gp })
            if (d != null && d.added) UnityEngine.InputSystem.InputSystem.RemoveDevice(d);
        Kb = null; Ms = null; Gp = null;
        foreach (var d in s_Disabled) if (d.added) UnityEngine.InputSystem.InputSystem.EnableDevice(d);
        s_Disabled.Clear();
        var settings = UnityEngine.InputSystem.InputSystem.settings;
        settings.backgroundBehavior = s_OrigBg;
        settings.editorInputBehaviorInPlayMode = s_OrigEd;
        Status = why;
        L("stop: " + why);
        Publish();
    }

    // ---- timeline helpers ----
    public static void Hold(params UnityEngine.InputSystem.Key[] k) { foreach (var x in k) Held.Add(x); }
    public static void Release(params UnityEngine.InputSystem.Key[] k) { foreach (var x in k) Held.Remove(x); }
    public static void ReleaseAll() { Held.Clear(); Lmb = Rmb = false; LookVel = Vector2.zero; GpHeld.Clear(); LStick = RStick = Vector2.zero; }
    // true on the single frame where t crosses `at`
    public static bool At(float t, float at) => t >= at && t - 1f / Fps < at;
    // true while at <= t < at+dur
    public static bool During(float t, float at, float dur) => t >= at && t < at + dur;

    public static object Get(object o, string name)
    {
        if (o == null) return null;
        var t = o.GetType();
        while (t != null)
        {
            var f = t.GetField(name, System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Public |
                                     System.Reflection.BindingFlags.NonPublic);
            if (f != null) return f.GetValue(o);
            var p = t.GetProperty(name, System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Public |
                                        System.Reflection.BindingFlags.NonPublic);
            if (p != null) return p.GetValue(o);
            t = t.BaseType;
        }
        return null;
    }

    public static void Set(object o, string name, object v)
    {
        var t = o.GetType();
        while (t != null)
        {
            var f = t.GetField(name, System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Public |
                                     System.Reflection.BindingFlags.NonPublic);
            if (f != null) { f.SetValue(o, v); return; }
            t = t.BaseType;
        }
        L("Set: no field " + name);
    }

    // Set a Cinemachine InputAxis (struct) field's Value, e.g. ("HorizontalAxis", yawDegrees)
    public static void SetAxis(Component c, string axis, float value)
    {
        var f = c.GetType().GetField(axis);
        object box = f.GetValue(c);
        box.GetType().GetField("Value").SetValue(box, value);
        f.SetValue(c, box);
    }
    public static float GetAxis(Component c, string axis)
    {
        object box = c.GetType().GetField(axis).GetValue(c);
        return (float)box.GetType().GetField("Value").GetValue(box);
    }

    public static Component Find(string typeName)
    {
        foreach (var mb in UnityEngine.Object.FindObjectsByType<MonoBehaviour>(FindObjectsInactive.Exclude))
            if (mb.GetType().Name == typeName) return mb;
        return null;
    }
    public static List<Component> FindAll(string typeName)
    {
        var r = new List<Component>();
        foreach (var mb in UnityEngine.Object.FindObjectsByType<MonoBehaviour>(FindObjectsInactive.Exclude))
            if (mb.GetType().Name == typeName) r.Add(mb);
        return r;
    }
}
public static class TCPad { static object Unused() {
