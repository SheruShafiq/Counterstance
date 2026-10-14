// Scene 0.2 — Ronin humanoid locomotion testbed: show the new rig's animation set in profile.
TC.OutDir = "D:/CSTrailer/frames/s02"; TC.Fps = 60; TC.Duration = 26f; TC.Warmup = 10;
S02.Init();
TC.Tick = S02.Tick;
TC.Begin(false);
EditorApplication.isPaused = false;
return TC.Status + "\n" + TC.Log;
}}
public static class S02
{
    static readonly List<(float at, System.Action act)> sched = new List<(float, System.Action)>();
    static Component orbit;
    static float yaw0;
    public static void Init()
    {
        sched.Clear(); built = false;
        orbit = TC.Find("CinemachineOrbitalFollow");
        TC.Set(orbit, "Radius", 3.4f);                       // runtime-only framing for the trailer
        TC.SetAxis(orbit, "VerticalAxis", 12f);
        yaw0 = TC.GetAxis(orbit, "HorizontalAxis");
        var cmcam = TC.Find("CinemachineCamera");
        object lens = cmcam.GetType().GetField("Lens").GetValue(cmcam);
        lens.GetType().GetField("FieldOfView").SetValue(lens, 58f);
        cmcam.GetType().GetField("Lens").SetValue(cmcam, lens);
    }
    // camera yaw path: orbit the idle Ronin, then turn steadily so a sideways strafe becomes a circle
    static float Yaw(float t)
    {
        if (t < 2f) return yaw0 + 60f * t;
        if (t < 12.4f) return yaw0 + 120f - 40f * (t - 2f);
        float y1 = yaw0 + 120f - 40f * 10.4f;
        if (t < 17.2f) return y1 - 12f * (t - 12.4f);
        float y2 = y1 - 12f * 4.8f;
        if (t < 22.6f) return y2 + 40f * (t - 17.2f);
        return y2 + 40f * 5.4f + 12f * (t - 22.6f);
    }

    static void Tap(float at, UnityEngine.InputSystem.Key k, float hold = 0.08f)
    {
        sched.Add((at, (System.Action)(() => TC.Hold(k))));
        sched.Add((at + hold, (System.Action)(() => TC.Release(k))));
    }
    static void Click(float at, bool right, float hold = 0.08f)
    {
        sched.Add((at, (System.Action)(() => { if (right) TC.Rmb = true; else TC.Lmb = true; })));
        sched.Add((at + hold, (System.Action)(() => { if (right) TC.Rmb = false; else TC.Lmb = false; })));
    }

    static bool built;
    public static void Tick(float t)
    {
        var W = UnityEngine.InputSystem.Key.W; var D = UnityEngine.InputSystem.Key.D;
        var A = UnityEngine.InputSystem.Key.A;
        var Sh = UnityEngine.InputSystem.Key.LeftShift; var Sp = UnityEngine.InputSystem.Key.Space;
        var C = UnityEngine.InputSystem.Key.C; var Q = UnityEngine.InputSystem.Key.Q;
        if (!built)
        {
            built = true;
            // 0-2 s: slow orbit around the idle Ronin
            sched.Add((2.0f, (System.Action)(() => TC.Hold(D))));                 // walk, side profile
            sched.Add((3.6f, (System.Action)(() => TC.Hold(Sh))));                // sprint
            Tap(5.0f, Sp); Tap(5.45f, Sp);                                         // jump, double jump
            Tap(6.9f, C);                                                          // sprint slide
            Tap(9.6f, Sp); Tap(9.95f, C);                                          // air slide
            Tap(11.4f, Q);                                                         // boost
            sched.Add((12.4f, (System.Action)(() => TC.Release(D, Sh))));
            Click(13.0f, false); Click(13.45f, false); Click(13.95f, false);       // 3-hit combo
            Click(15.6f, true, 1.1f);                                              // guard
            sched.Add((17.2f, (System.Action)(() => TC.Hold(A, Sh))));             // sprint back the other way
            Tap(18.2f, Sp); Tap(18.6f, Sp);
            Tap(19.6f, Q);
            Tap(20.6f, C);
            sched.Add((22.6f, (System.Action)(() => TC.Release(A, Sh))));
            Click(23.2f, false); Click(23.65f, false); Click(24.15f, false);
        }
        for (int i = sched.Count - 1; i >= 0; i--)
            if (t >= sched[i].at) { var a = sched[i].act; sched.RemoveAt(i); a(); }

        TC.SetAxis(orbit, "HorizontalAxis", Mathf.Repeat(Yaw(t) + 180f, 360f) - 180f);
    }
}
