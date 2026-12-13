// BodyParts3D coordinates in metres, with Y pointing up. The scapula carries
// the hanging arm with it, while the clavicle pivots near the sternum.
function smooth(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function shoulderOffset(x, y, z) {
  const side = Math.abs(x);
  if (y < .693 || y > 1.509 || side < .018) return [0, 0, 0];

  // The forearm lies outside the hip in the reference pose. Move the whole
  // limb, including the fingertips, without pulling the flank upward with it.
  const edge = .148 + .043 * (1 - smooth(.98, 1.15, y));
  const arm = smooth(edge, edge + .034, side);
  const clavicle = .35 * smooth(.018, .09, side) + .65 * smooth(.035, .17, side);
  const collar = clavicle * smooth(1.18, 1.43, y);
  const neck = 1 - smooth(1.455, 1.509, y) * (1 - smooth(.043, .075, side));
  const weight = Math.max(arm, collar) * neck;

  const cap = smooth(1.105, 1.405, y);
  const back = (1 - smooth(-.095, -.01, z)) * (1 - smooth(.09, .185, side));
  return [
    -Math.sign(x) * .009 * cap * weight,
    .049 * weight,
    (.005 - .009 * back) * cap * weight
  ];
}

export function bindShoulders(name, geometry) {
  if (!['skin_body', 'effort-shoulder', 'effort-neck'].includes(name)) return null;
  const {position, normal} = geometry.attributes;
  const vertices = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const [dx, dy, dz] = shoulderOffset(x, y, z);
    if (!dy) continue;
    // The scan has a second skin surface facing inward. Keep it just below
    // the shoulder cap as the collar rises, including in the two-sided CPU view.
    const inward = (y - 1.35) * normal.getY(i) + (z + .042) * normal.getZ(i) < -.02;
    const inset = name === 'skin_body' && inward ? .045 * dy * smooth(1.33, 1.4, y) : 0;
    vertices.push({i, dx: dx + inset * normal.getX(i), dy: dy + inset * normal.getY(i), dz: dz + inset * normal.getZ(i)});
  }
  if (!vertices.length) return null;

  // Restore exactly before the breathing, hand and jaw writers run again.
  // They cache their last poses and may skip redundant updates entirely.
  const previous = new Float32Array(vertices.length * 3);
  const originalNormals = new Float32Array(normal.array.length);
  let applied = false;
  function reset() {
    if (!applied) return;
    let j = 0;
    for (const {i} of vertices) {
      position.setXYZ(i, previous[j], previous[j+1], previous[j+2]);
      j += 3;
    }
    normal.array.set(originalNormals);
    position.needsUpdate = normal.needsUpdate = true;
    applied = false;
  }

  function shrug(lift) {
    reset();
    if (!(lift > 0)) return;
    const amount = Math.min(lift, 1);
    originalNormals.set(normal.array);
    let j = 0;
    for (const {i, dx, dy, dz} of vertices) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      previous[j++] = x;
      previous[j++] = y;
      previous[j++] = z;
      position.setXYZ(i, x + dx * amount, y + dy * amount, z + dz * amount);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    applied = true;
  }
  shrug.reset = reset;
  return shrug;
}
