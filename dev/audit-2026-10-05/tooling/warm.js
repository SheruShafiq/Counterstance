const t0 = performance.now(); Game.startPlayground(9); __run(0.6); const t1 = performance.now(); __run(5); const t2 = performance.now();
return { startPlaygroundMs: Math.round(t1 - t0), fiveSecondsOfGameMs: Math.round(t2 - t1) };
