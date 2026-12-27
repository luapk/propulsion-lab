/* The salaryman's arms when he is up and about (Paul, 27 Dec: his hands were buried in his body). The walk and stand clips fold them across a slimmer figure than his, straight through the jacket.
   makeArms(THREE, model) remembers the arms as modelled; the function it returns runs after the mixer each frame: k 1 = arms hang at his sides with a small swing against his stride, 0 = whatever the clip says. */
export const makeArms = (THREE, m) => {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), b = n => m.getObjectByName('mixamorig' + n), rest = o => o.quaternion.clone();
  const L = b('LeftUpLeg'), R = b('RightUpLeg'), sides = [['Left', L, 1], ['Right', R, -1]].map(([n, leg, s]) => { const o = { s, leg, knee: b(n + 'Leg'), sh: b(n + 'Shoulder'), arm: b(n + 'Arm'), fore: b(n + 'ForeArm'), hand: b(n + 'Hand'), tip: b(n + 'HandMiddle4'), q: [] }; o.r = [o.sh, o.arm, o.fore, o.hand].map(rest); return o; });
  const side = V(), fwd = V(), up = new THREE.Vector3(0, 1, 0), p0 = V(), p1 = V(), dir = V(), want = V(), dq = Q(), pw = Q(), sv = Array.from({ length: 4 }, Q);
  const aim = (o, child, x, y, z) => { o.updateWorldMatrix(true, false); child.updateWorldMatrix(false, false); o.getWorldPosition(p0); child.getWorldPosition(p1); dir.subVectors(p1, p0).normalize(); want.set(0, 0, 0).addScaledVector(side, x).addScaledVector(up, y).addScaledVector(fwd, z).normalize();
    dq.setFromUnitVectors(dir, want); o.parent.getWorldQuaternion(pw); const inv = pw.clone().invert(); o.quaternion.premultiply(inv.multiply(dq).multiply(pw)); };
  return k => { if (k < .002) return; L.updateWorldMatrix(true, false); R.updateWorldMatrix(true, false); side.subVectors(L.getWorldPosition(p0), R.getWorldPosition(p1)); side.y = 0; side.normalize(); fwd.crossVectors(side, up).normalize();
    for (const o of sides) { const B = [o.sh, o.arm, o.fore, o.hand]; B.forEach((x, i) => sv[i].copy(x.quaternion));
      o.knee.updateWorldMatrix(true, false); o.leg.getWorldPosition(p0); o.knee.getWorldPosition(p1); const sw = THREE.MathUtils.clamp(-p1.sub(p0).normalize().dot(fwd) * .55, -.3, .3); /* the arm goes back as its own leg comes forward */
      B.forEach((x, i) => x.quaternion.copy(o.r[i])); aim(o.arm, o.fore, o.s * .17, -1, sw - .03); aim(o.fore, o.hand, o.s * .06, -1, sw * 1.15 + .14); aim(o.hand, o.tip, o.s * -.02, -1, sw + .1);
      B.forEach((x, i) => { if (k < 1) x.quaternion.slerpQuaternions(sv[i], x.quaternion.clone(), k); }); } }; };
