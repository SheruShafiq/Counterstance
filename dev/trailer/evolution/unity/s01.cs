// Scene 0.1 — capsule era: movement kit, then parry -> counter combat against the enemy NPC.
TC.OutDir = "D:/CSTrailer/frames/s01"; TC.Fps = 60; TC.Duration = 48f; TC.Warmup = 10;
UnityEngine.Random.InitState(S01.Seed);
S01.Init();
TC.Tick = S01.Tick;
TC.Begin(false);
EditorApplication.isPaused = false;
return TC.Status + "\n" + TC.Log;
}}
public static class S01
{
    public static int Seed = 7;
    static Transform player, cam;
    static Component enemy, enemyHealth, combat;
    static Animator enemyAnim;
    static string phase = "move";
    static float phaseT, startYaw, deathT = -1, lastTeleT = -99, safeAfter = 0;
    static bool wasTele;
    static int counters, combos;
    static readonly List<(float at, System.Action act)> sched = new List<(float, System.Action)>();

    public static void Init()
    {
        phase = "move"; phaseT = 0; deathT = -1; wasTele = false; counters = 0; combos = 0; safeAfter = 0; sched.Clear();
        combat = TC.Find("PlayerCombat");
        player = combat.transform;
        cam = Camera.main.transform;
        enemy = TC.Find("EnemyAttacker");
        foreach (var h in TC.FindAll("Health")) if (h.transform != player) enemyHealth = h;
        enemyAnim = TC.Get(enemy, "_combatAnimator") as Animator;
        startYaw = cam.eulerAngles.y;
        TC.Set(enemy, "flurryChance", 0f);   // runtime-only: script two single attacks first
        TC.L($"player={player.position} enemy={enemy.transform.position} camYaw={startYaw:F0}");
    }

    static void Tap(float now, float delay, UnityEngine.InputSystem.Key k, float hold = 0.08f)
    {
        sched.Add((now + delay, (System.Action)(() => TC.Hold(k))));
        sched.Add((now + delay + hold, (System.Action)(() => TC.Release(k))));
    }
    static void Click(float now, float delay, bool right, float hold = 0.08f)
    {
        sched.Add((now + delay, (System.Action)(() => { if (right) TC.Rmb = true; else TC.Lmb = true; })));
        sched.Add((now + delay + hold, (System.Action)(() => { if (right) TC.Rmb = false; else TC.Lmb = false; })));
    }

    static void AimYaw(float target, float gain = 14f)
    {
        float err = Mathf.DeltaAngle(cam.eulerAngles.y, target);
        TC.LookVel = new Vector2(Mathf.Clamp(err * gain, -1600f, 1600f), 0f);
    }
    static float YawTo(Vector3 p)
    {
        var d = p - player.position; d.y = 0;
        return Quaternion.LookRotation(d).eulerAngles.y;
    }

    public static void Tick(float t)
    {
        for (int i = sched.Count - 1; i >= 0; i--)
            if (t >= sched[i].at) { var a = sched[i].act; sched.RemoveAt(i); a(); }

        bool enemyAlive = enemy != null && enemyHealth != null && !(bool)TC.Get(enemyHealth, "IsDead");
        var W = UnityEngine.InputSystem.Key.W; var Sh = UnityEngine.InputSystem.Key.LeftShift;

        switch (phase)
        {
            case "move":
                // turn right and run down the street: walk -> sprint -> jump -> double jump -> slide -> boost
                if (t < 1.0f) AimYaw(startYaw + 95f); else TC.LookVel = Vector2.zero;
                if (TC.At(t, 0.3f)) TC.Hold(W);
                if (TC.At(t, 1.2f)) TC.Hold(Sh);
                if (TC.At(t, 2.3f)) Tap(t, 0, UnityEngine.InputSystem.Key.Space);
                if (TC.At(t, 2.75f)) Tap(t, 0, UnityEngine.InputSystem.Key.Space);
                if (TC.At(t, 3.9f)) Tap(t, 0, UnityEngine.InputSystem.Key.C);
                if (TC.At(t, 5.6f)) Tap(t, 0, UnityEngine.InputSystem.Key.Q);
                if (TC.At(t, 6.4f)) { TC.Release(Sh); TC.Release(W); phase = "turn"; phaseT = t; TC.L("turn"); }
                break;

            case "turn":
                if (!enemyAlive) { phase = "end"; break; }
                AimYaw(YawTo(enemy.transform.position), 10f);
                if (t - phaseT > 0.9f) { TC.Hold(W, Sh); phase = "approach"; phaseT = t; TC.L("approach"); }
                break;

            case "approach":
            {
                if (!enemyAlive) { phase = "end"; break; }
                AimYaw(YawTo(enemy.transform.position));
                float dist = Vector3.Distance(player.position, enemy.transform.position);
                if (dist < 9f) TC.Release(Sh);
                if (dist < 2.6f || t - phaseT > 6f) { TC.Release(W, Sh); phase = "fight"; phaseT = t; TC.L($"fight dist={dist:F1}"); }
                break;
            }

            case "fight":
            {
                if (!enemyAlive) { if (deathT < 0) { deathT = t; TC.L("enemy dead"); } phase = "end"; break; }
                var ep = enemy.transform.position;
                AimYaw(YawTo(ep) + 40f, 9f);
                float dist = Vector3.Distance(player.position, ep);
                bool tele = (bool)TC.Get(enemy, "IsTelegraphing");
                string ePhase = TC.Get(enemy, "_phase")?.ToString();
                // keep in range while the enemy is idle/recovering (walking toward it also faces it)
                if (!tele && ePhase != "Active" && dist > 2.4f) TC.Hold(W); else TC.Release(W);

                if (tele && !wasTele)
                {
                    int step = enemyAnim != null ? enemyAnim.GetInteger("ComboStep") : 1;
                    bool flurry = step == 3;
                    lastTeleT = t;
                    TC.L($"telegraph step={step} hp={TC.Get(enemyHealth, "Current")}");
                    sched.RemoveAll(s => true); TC.Lmb = false; TC.Rmb = false;
                    safeAfter = t + (flurry ? 2.9f : 1.5f);
                    if (counters >= 1) TC.Set(enemy, "flurryChance", 1f);   // next choice: the flurry finale
                    if (flurry)
                    {
                        Click(t, 0.45f, true, 0.15f);
                        // counter only once we've shown a couple of normal counters; otherwise just show the 20-hit auto-parry
                        if (counters >= 2) { Click(t, 2.0f, false); counters++; }
                    }
                    else
                    {
                        Click(t, 0.33f, true, 0.12f);
                        Click(t, 0.62f, false);
                        counters++;
                    }
                }
                // a basic 3-hit combo whenever the enemy is in recovery and we've got time
                if (!tele && ePhase == "Recovery" && dist < 3.2f && t > safeAfter && combos < 2 && sched.Count == 0)
                {
                    Click(t, 0.0f, false); Click(t, 0.3f, false); Click(t, 0.6f, false);
                    combos++; TC.L("combo");
                }
                wasTele = tele;
                break;
            }

            case "end":
                if (deathT < 0) deathT = t;
                TC.LookVel = new Vector2(120f, 0f);       // slow orbit as the curtain falls
                if (t - deathT > 2.2f) TC.Duration = t;   // stop
                break;
        }
    }
}
