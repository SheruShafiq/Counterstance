// Dev-only: a scripted player that parries on contact (via harness) and attacks whatever it's locked onto.
window.__autoplay = (sec, each) => {
  let cd = 0;
  __run(sec, (i) => {
    cd -= 1 / 60;
    const t = Player.target;
    if (t && cd <= 0 && Player.state === 'free' && Math.hypot(t.x - Player.x, t.z - Player.z) < 6) { Input.press('attack'); cd = 0.35; }
    if (t) { const a = Math.atan2(t.x - Player.x, t.z - Player.z); Cam.yaw += wrapAngle(a + Math.PI - Cam.yaw) * 0.05; }
    return each ? each(i) : false;
  });
};
export default true;
