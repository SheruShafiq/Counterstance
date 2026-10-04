// Dev-only: actual game rig, repeatable cameras, authored-target errors in metres.
// await import('/dev/pose-study.js'); await poseStudy.sheet('poses', rows);
'use strict';
window.poseStudy = {
  metrics(p) {
    const e = { x: 0, y: 0, z: 0, yaw: 0, build: BUILD.player, anim: { pose: p } }, J = solveRig(e, newJoints());
    const target = (r, a, y) => J.neck.clone().addScaledVector(J.cF, Math.cos(a) * r).addScaledVector(J.cRt, Math.sin(a) * r).add(new V3(0, y, 0));
    const hr = target(p.rR, p.aR, p.yR), hl = target(p.rL, p.aL, p.yL).lerp(J.haR.clone().addScaledVector(J.bDir, -.156), p.grip);
    const round = v => +v.toFixed(4);
    return { rightMiss: round(J.haR.distanceTo(hr)), leftMiss: round(J.haL.distanceTo(hl)), rightFootLift: round(J.ftR.y - p.fRy), leftFootLift: round(J.ftL.y - p.fLy), leftHandY: round(J.haL.y * p.sq), bladeMinY: round(Math.min(J.haR.y, J.tip.y) * p.sq), rightReach: round(J.shR.distanceTo(hr)), leftReach: round(J.shL.distanceTo(hl)) };
  },
  async sheet(name, rows) {
    const w = 380, h = 320, views = [[3, 1.7, 3.2], [3.8, 1.25, -.1], [-3, 1.7, -3.2]];
    const canvas = document.createElement('canvas'); canvas.width = w * views.length; canvas.height = h * rows.length;
    const ctx = canvas.getContext('2d'), renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#26282b');
    const camera = new THREE.PerspectiveCamera(35, w / h, .1, 30);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: '#303235' }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.06; scene.add(floor);
    const grid = new THREE.GridHelper(6, 12, '#56585a', '#393b3e'); grid.position.y = -.055; scene.add(grid);
    const fig = new Figure(BUILD.player, { rim: '#efe8d8', base: '#383840', accessories: ['headband'] }); scene.add(fig.group);
    const ent = { x: 0, y: 0, z: 0, yaw: 0, build: BUILD.player, anim: { pose: null }, sheathed: false }, J = newJoints();
    rows.forEach(([label, p, sheath], row) => {
      ent.anim.pose = p; ent.sheathed = sheath; solveRig(ent, J); fig.update(J, ent); fig.shadow.visible = false;
      views.forEach((v, col) => {
        camera.position.set(...v); camera.lookAt(0, .6, 0); renderer.render(scene, camera);
        ctx.drawImage(renderer.domElement, col * w, row * h); ctx.fillStyle = '#fff'; ctx.font = '15px monospace'; ctx.fillText(label + ' / ' + ['front', 'side', 'back'][col], col * w + 12, row * h + 23);
      });
    });
    fig.dispose(); renderer.dispose(); floor.geometry.dispose(); floor.material.dispose(); grid.geometry.dispose(); grid.material.dispose();
    await fetch('/shot?name=' + name, { method: 'POST', body: canvas.toDataURL('image/png') });
    return rows.map(([label, p]) => ({ label, ...this.metrics(p) }));
  },
};
