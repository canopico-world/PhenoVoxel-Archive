import * as T from 'three';

// Side order follows the specimen atlas. Coordinates are metres, nose towards -Y.
// Bellardita & Kiehn (2015), Fig. 1. The contact fractions are rounded
// illustrations. Cycle counts, excursions and trunk flexion are display choices.
export const gaits = {
  walk: {cycles: 4, stance: .70, phases: [.25, .75, 0, .5], reach: 4.8, lift: 3.1},
  trot: {cycles: 6, stance: .50, phases: [0, .5, .5, 0], reach: 6, lift: 3.6},
  run:  {cycles: 8, stance: .32, phases: [.57, .57, 0, 0], reach: 7.4, lift: 4.2}
};
const turn = Math.PI * 2;
const smooth = T.MathUtils.smoothstep;
export function gaitFrame(action, seconds) {
  const gait = gaits[action];
  const time = T.MathUtils.clamp(seconds, 0, 6);
  const phase = (time * gait.cycles / 6) % 1;
  const paws = gait.phases.map(offset => {
    const q = (phase + 1 - offset) % 1;
    const planted = q < gait.stance;
    const u = planted ? q / gait.stance : (q - gait.stance) / (1 - gait.stance);
    const arc = planted ? 0 : Math.sin(Math.PI * u) ** 2;
    return {
      planted,
      travel: gait.reach * (planted ? 2 * u - 1 : Math.cos(Math.PI * u)),
      lift: gait.lift * arc,
      curl: -.32 * arc * Math.cos(Math.PI * u)
    };
  });
  const bound = action === 'run';
  const airborne = paws.every(p => !p.planted);
  const bob = bound ? 1.1 - 1.65 * Math.cos(2 * turn * (phase - .19)) : .48 - .48 * Math.cos(2 * turn * phase);
  const bend = bound ? Math.sin(turn * (phase - .13)) : .12 * Math.cos(phase * turn);
  const roll = bound ? 0 : Math.sin(turn * phase) * (action === 'walk' ? 1 : .55);
  let stage;
  if (airborne) stage = 'Aerial phase · all paws clear';
  else if (bound) stage = paws[2].planted ? 'Hind pair in contact' : 'Fore pair in contact';
  else if (action === 'trot') stage = paws[0].planted ? 'Right fore and left hind support' : 'Left fore and right hind support';
  else stage = paws.filter(p => p.planted).length + ' paws supporting the body';
  return {time, phase, paws, bob, bend, roll, stage};
}

// The skin, fur and visible atlas layers share a continuous displacement
// field. Cache the partition once. Deform from the original, never the last pose.
function bind(mesh) {
  const position = mesh.geometry.attributes.position;
  const base = new Float32Array(position.count * 3);
  const weights = new Float32Array(position.count * 5);
  const id = mesh.userData.structureId;
  const toes = ['living:forepaws','living:hindpaws','living:claws'].includes(id);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    base.set([x, y, z], 3 * i);
    const lateral = Math.abs(x - .0185);
    const front = y < .05;
    const length = front ? .031 : .072;
    const window = 1 - smooth(Math.abs(y - length), front ? .008 : .009, front ? .016 : .015);
    const flank = smooth(lateral, .003, front ? .006 : .007);
    const low = 1 - smooth(z, -.0028, front ? .0105 : .009);
    const leg = toes ? 1 : window * flank * low;
    const foot = toes ? 1 : leg * (1 - smooth(z, -.003, .003));
    weights[5*i] = (front ? 0 : 2) + (x < .0185 ? 0 : 1);
    weights[5*i+1] = leg;
    weights[5*i+2] = foot;
    weights[5*i+3] = smooth(y, .026, .049) * (1 - smooth(y, .055, .082));
    weights[5*i+4] = smooth(y, .081, .125);
  }
  return {position, base, weights};
}
function poseMesh(binding, frame) {
  const {position, base, weights} = binding;
  for (let i = 0; i < position.count; i++) {
    const j = 3*i, k = 5*i;
    const x = base[j], y = base[j+1], z = base[j+2];
    const paw = frame.paws[weights[k]];
    const leg = weights[k+1], foot = weights[k+2], spine = weights[k+3], tail = weights[k+4];
    const fore = weights[k] < 2;
    const arm = y - (fore ? .030 : .076);
    const pivot = (z + .0072) * foot;
    // Push-off rotates toes about the ankle. The elbows and knees flex
    // in opposite directions and the mid-back arches during gathering.
    const flexion = (fore ? 1 : -1) * .70 * (leg - foot) * paw.lift;
    const dx = frame.roll * (.00085 * spine - .0028 * tail) * (1 - leg);
    const dy = (leg * paw.travel + flexion) * .001 - pivot * paw.curl;
    const dz = .001 * (leg * paw.lift + (1-leg) * (frame.bob + 1.9 * frame.bend * spine + tail * (2.8 - frame.bend))) + foot * arm * paw.curl;
    position.setXYZ(i, x + dx, y + dy, z + dz);
  }
  position.needsUpdate = true;
}
export function updateGait(atlas, action, time) {
  if (!Object.hasOwn(gaits, action)) {
    if (!atlas.gait) return;
    for (const {position, base} of atlas.gait.values()) {
      for (let i=0; i<position.count; i++) position.setXYZ(i,base[3*i],base[3*i+1],base[3*i+2]);
      position.needsUpdate = true;
    }
    atlas.gait = null;
    for (const group of atlas.exterior.values()) group.position.z = 0;
    return;
  }
  const frame = gaitFrame(action, time);
  atlas.gait ??= new Map();
  function move(mesh) {
    if (!mesh.isMesh || !mesh.visible) return;
    let binding = atlas.gait.get(mesh);
    if (!binding) {
      binding = bind(mesh);
      atlas.gait.set(mesh, binding);
    }
    poseMesh(binding, frame);
  }
  for (const mesh of atlas.parts.values()) move(mesh);
  for (const [id, group] of atlas.exterior) {
    if (id === 'living:skin') {
      if (group.visible) group.traverse(move);
    } else group.position.z = frame.bob * .001;
  }
  return frame;
}
