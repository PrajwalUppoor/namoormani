/* The house: metres. Front faces +z. Ground floor .6, upstairs 3.7, loft 3.2, courtyard sunk to .15 */
const Q = {};               // movable things the interactions need
const FL = .6, UP = 3.7, AT = 3.2, E = 2.7, R = 5.43;

/* ---------- plinth and floors ---------- */
function floorsAndSteps() {
  // red-oxide floor as a ring around the courtyard
  for (const [a, b, c, d] of [[-10, 10, -9.8, -2.6], [-10, 10, 2.6, 10], [-10, -2.8, -2.6, 2.6], [2.8, 10, -2.6, 2.6]]) { box(M.oxide, a, .3, c, b, FL, d); floor(a, b, c, d, FL); }
  box(M.oxide, -10.6, .3, 10, 10.6, FL, 12.8); floor(-10.6, 10.6, 10, 12.8, FL);
  box(M.laterite, -10.25, 0, -10.05, 10.25, .32, 10); box(M.laterite, -10.75, 0, 10, 10.75, .5, 12.92);
  for (const [y, z] of [[.4, 13.35], [.2, 13.8]]) { box(M.stone, -1.6, 0, 12.8, 1.6, y, z); floor(-1.6, 1.6, 12.8, z, y); }
  box(M.stone, 10.1, 0, -7.5, 10.9, .3, -5.8); floor(10, 10.9, -7.5, -5.8, .3);
  // courtyard: granite edging, stone bed, drain
  floor(-2.8, 2.8, -2.6, 2.6, .15); box(M.stone, -2.8, .1, -2.6, 2.8, .33, 2.6);
  for (const s of [-1, 1]) { box(M.stone, -3.1, .32, s * 2.75 - .17, 3.1, FL + .03, s * 2.75 + .17); box(M.stone, s * 2.95 - .17, .32, -2.75, s * 2.95 + .17, FL + .03, 2.75); }
  floors.find(f => f.y === .15).y = .33;
}

/* turned pillar: stone foot, swollen shaft, rings, bracket capital */
function pillar(x, z, y0, y1, r = .15) {
  const h = y1 - y0, H = h - .62;
  box(M.stone, x - .2, y0, z - .2, x + .2, y0 + .2, z + .2);
  put(M.wood, lathe([[0, 0], [r * 1.25, 0], [r * 1.3, .05], [r, .1], [r * 1.12, .16], [r * 1.42, H * .22], [r * 1.36, H * .36], [r, H * .7], [r * .78, H * .86], [r * 1.15, H * .885], [r * 1.15, H * .91], [r * .8, H * .93], [r * 1.25, H * .965], [r * 1.25, H], [0, H]]), x, y0 + .2, z);
  box(M.carve, x - .19, y0 + .2 + H, z - .19, x + .19, y0 + .36 + H, z + .19); box(M.wood, x - .42, y1 - .26, z - .09, x + .42, y1 - .1, z + .09); box(M.wood, x - .09, y1 - .26, z - .42, x + .09, y1 - .1, z + .42);
  solid(x - .17, x + .17, z - .17, z + .17, y0, y1);
}

function shell() {
  const p = M.plaster, D = 2.55; // D: door head height
  // outer walls
  wall('z', -10, -9.8, 5, 0, 3.35, p, [[-8, -7, 1.5, 2.5], [-1.6, -.4, 1.5, 2.5], [2, 3, 1.5, 2.5]]);
  wall('z', 10, -9.8, 5, 0, 3.35, p, [[-7.2, -6.1, FL, D], [-1.6, -.4, 1.5, 2.5], [2, 3, 1.5, 2.5]]);
  wall('x', -9.8, -10, 10, 0, 3.35, p, [[-7, -6, 1.6, 2.4], [-1.7, .3, 1.75, 2.55], [6.2, 7.4, 1.6, 2.5]]);
  for (const [a, b] of [[-8, -7], [-1.6, -.4], [2, 3]]) win('z', -10, a, b, 1.5, 2.5);
  for (const [a, b] of [[-1.6, -.4], [2, 3]]) win('z', 10, a, b, 1.5, 2.5);
  win('x', -9.8, -7, -6, 1.6, 2.4); win('x', -9.8, -1.7, .3, 1.75, 2.55, false); win('x', -9.8, 6.2, 7.4, 1.6, 2.5); frame('z', 10, -7.2, -6.1, FL, D);
  // rear rooms
  wall('x', -5.5, -10, 10, FL, 4.75, p, [[-5.3, -4.3, FL, D], [.3, 1.5, FL, D], [3, 4.4, 1.6, 2.4]]); frame('x', -5.5, -5.3, -4.3, FL, D, .2, .5, M.carve); frame('x', -5.5, .3, 1.5, FL, D); win('x', -5.5, 3, 4.4, 1.6, 2.4);
  wall('z', -3, -9.8, -5.5, FL, 3.3, p);
  // side rooms
  wall('z', -6, -5.5, 5, FL, 4.6, p, [[-1, .1, FL, D], [2, 3.2, 1.5, 2.4]]); frame('z', -6, -1, .1, FL, D); win('z', -6, 2, 3.2, 1.5, 2.4);
  wall('z', 6, -5.5, 5, FL, 4.6, p, [[-1, .1, FL, D], [2, 3.2, 1.5, 2.4]]); frame('z', 6, -1, .1, FL, D); win('z', 6, 2, 3.2, 1.5, 2.4);
  box(M.plank, -10, 3.25, -5.5, -6, 3.31, 5); box(M.plank, 6, 3.25, -5.5, 10, 3.31, 5); box(M.plank, -10, 3.2, -9.8, -3, 3.27, -5.5);
  for (let z = -5; z < 5; z += 1.1) for (const s of [-1, 1]) box(M.wood, Math.min(s * 6, s * 10), 3.12, z, Math.max(s * 6, s * 10), 3.25, z + .1);
  // front block, ground
  wall('x', 5, -10, -4, FL, 5.9, p); wall('x', 5, 4, 10, FL, 3.5, p, [[6.2, 7.3, FL, D]]); frame('x', 5, 6.2, 7.3, FL, D);
  wall('x', 5, -4, 4, 3.2, 4.72, p); box(M.carve, -4, 3, 4.82, 4, 3.24, 5.18); wall('x', 5, 4, 10, 3.5, 4.72, p);
  wall('x', 5, -4, 10, 4.72, 5.6, p, [[-3.4, -.4, 4.72, 5.6], [.4, 3.4, 4.72, 5.6]]); wall('x', 5, -4, 10, 5.6, 5.9, p); win('x', 5, -3.4, -.4, 4.72, 5.6); win('x', 5, .4, 3.4, 4.72, 5.6);
  wall('x', 10, -10, 10, 0, 3.6, p, [[-.8, .8, FL, 2.6], [-7.6, -6.2, 1.35, 2.45], [6.2, 7.6, 1.35, 2.45], [-3.4, -2.4, 1.35, 2.45], [2.4, 3.4, 1.35, 2.45]]);
  for (const [a, b] of [[-7.6, -6.2], [6.2, 7.6], [-3.4, -2.4], [2.4, 3.4]]) win('x', 10, a, b, 1.35, 2.45);
  frame('x', 10, -.8, .8, FL, 2.6, .22, .56, M.carve); frame('x', 10, -.66, .66, FL, 2.5, .1, .7); box(M.carve, -1.5, 2.83, 9.74, 1.5, 3.12, 10.3);
  wall('z', -4, 5, 10, FL, 3.5, p, [[6.9, 8, FL, D]]); frame('z', -4, 6.9, 8, FL, D); wall('z', 4, 5, 10, FL, 3.5, p, [[5.9, 7, FL, D]]); frame('z', 4, 5.9, 7, FL, D);
  for (const x of [-2.4, 2.4]) pillar(x, 5.1, FL, 3.05);
  // upstairs: floor with stair opening, lattice band along the front
  const slab = (a, b, c, d) => { box(M.oxide, a, 3.62, c, b, UP, d); box(M.plank, a, 3.5, c, b, 3.62, d); floor(a, b, c, d, UP); };
  slab(-10, 10, 5, 8.5); slab(-10, 4.5, 8.5, 10); slab(8.7, 10, 8.5, 10); for (let x = -9.6; x < 10; x += .9) box(M.wood, x, 3.36, 5, x + .11, 3.5, x > 4.3 && x < 8.7 ? 8.5 : 10);
  const holes = []; for (let x = -9.4; x < 9; x += 1.9) holes.push([x, x + 1.6, 4.25, 5.45]); wall('x', 10, -10, 10, 3.6, 5.9, p, holes); for (const h of holes) win('x', 10, h[0], h[1], h[2], h[3], false);
  wall('z', -10, 5, 10, 0, 5.9, p, [[7, 8.2, 4.4, 5.4]]); wall('z', 10, 5, 10, 0, 5.9, p, [[6.4, 7.6, 4.4, 5.4]]); win('z', -10, 7, 8.2, 4.4, 5.4); win('z', 10, 6.4, 7.6, 4.4, 5.4);
  for (const x of [-6, -2, 2]) pillar(x, 7.5, UP, 6.75, .12); box(M.wood, -10, 6.65, 7.4, 10, 6.85, 7.6);
  // stairs
  const n = 13; for (let i = 0; i < n; i++) { const x = 4.5 + i * .323, y = FL + (i + 1) * .238; box(M.wood, x, y - .06, 8.65, x + .36, y, 9.85); box(M.plank, x + .3, y - .06, 8.68, x + .33, y + .2, 9.82); }
  floor(4.4, 8.75, 8.6, 9.86, FL, UP); beam(M.wood, V(4.4, .75, 8.62), V(8.7, 3.72, 8.62), .08, .3);
  solid(4.9, 8.7, 8.5, 8.6, FL, 3.3); for (let x = 4.5; x < 8.8; x += .3) put(M.wood, new THREE.CylinderGeometry(.022, .03, .85, 6), x, UP + .42, 8.5); box(M.wood, 4.4, UP + .82, 8.46, 8.8, UP + .9, 8.54); solid(4.4, 8.7, 8.42, 8.56, UP, UP + .9); box(M.wood, 4.42, UP, 8.46, 4.5, UP + .9, 10, 1);
  // loft
  box(M.plank, 3.5, AT - .1, -9.66, 9.86, AT, -5.64); floor(3.5, 9.9, -9.7, -5.6, AT); for (let x = 3.6; x < 9.8; x += .9) box(M.wood, x, AT - .24, -9.7, x + .1, AT - .1, -5.6);
  solid(3.3, 3.5, -9.7, -5.6, AT, AT + 1); solid(8.9, 9.1, -9.7, -5.6, AT, AT + 1); solid(3.5, 9, -9.7, -8.7, AT, AT + 1);
  for (const s of [-.24, .24]) rod(M.wood, V(2.35, FL, -7.6 + s), V(3.55, AT + .5, -7.6 + s), .04); for (let i = 1; i < 9; i++) rod(M.wood, V(2.35 + i * .115, FL + i * .3, -7.86), V(2.35 + i * .115, FL + i * .3, -7.34), .025);
  // courtyard pillars and beams
  for (const x of [-3.35, 3.35]) for (const z of [-3.2, 3.2]) pillar(x, z, FL, 3.2); for (const x of [-3.35, 3.35]) pillar(x, 0, FL, 3.2);
  for (const s of [-1, 1]) { box(M.carve, -3.5, 3.1, s * 3.2 - .11, 3.5, 3.34, s * 3.2 + .11); box(M.carve, s * 3.35 - .11, 3.1, -3.2, s * 3.35 + .11, 3.34, 3.2); }
  // jagali pillars and raised seat
  for (const x of [-10, -7, -4.2, -1.9, 1.9, 4.2, 7, 10]) pillar(x, 12.35, FL, 2.92); box(M.carve, -10.3, 2.8, 12.24, 10.3, 3, 12.46);
  for (const [a, b] of [[-9.9, -1.7], [1.7, 9.9]]) { box(M.oxide, a, FL, 10.14, b, 1.02, 10.95, 1); floors.push({ x0: a, x1: b, z0: 10.1, z1: 10.95, y: 1.02 }); }
}

function roofs() {
  const S = 5, o = 11, i = 2.2, zb = -10.8, zi = -2, r = 6.6, zr = -6.4;
  for (const s of [-1, 1]) {
    roof([[s * o, E, zb], [s * o, E, S], [s * r, R, S], [s * r, R, zr]]);
    roof([[s * i, E, zi], [s * i, E, 2], [s * 5.2, 4.56, S], [s * r, R, S], [s * r, R, zr]]);
    ridge([s * r, R, zr], [s * r, R, S]); ridge([s * o, E, zb], [s * r, R, zr]);
  }
  roof([[-o, E, zb], [o, E, zb], [r, R, zr], [-r, R, zr]]); roof([[-i, E, zi], [i, E, zi], [r, R, zr], [-r, R, zr]]); roof([[-i, E, 2], [i, E, 2], [5.2, 4.56, S], [-5.2, 4.56, S]]); ridge([-r, R, zr], [r, R, zr]);
  // upper roof
  const e = 5.7, t = 7.8, a = 11, z0 = 4.15, z1 = 10.95, m = 7.55, k = 7.7;
  roof([[-a, e, z1], [a, e, z1], [k, t, m], [-k, t, m]]); roof([[-a, e, z0], [a, e, z0], [k, t, m], [-k, t, m]]); for (const s of [-1, 1]) { roof([[s * a, e, z0], [s * a, e, z1], [s * k, t, m]]); ridge([s * a, e, z0], [s * k, t, m]); ridge([s * a, e, z1], [s * k, t, m]); } ridge([-k, t, m], [k, t, m]);
  for (const s of [-1, 1]) put(M.clay, lathe([[0, 0], [.16, .02], [.08, .12], [.13, .22], [.05, .36], [0, .55]], 10), s * k, t + .1, m);
  // jagali lean-to
  roof([[-11.7, 2.5, 13.5], [11.7, 2.5, 13.5], [10.4, 3.72, 10.1], [-10.4, 3.72, 10.1]]); for (const s of [-1, 1]) ridge([s * 11.7, 2.5, 13.5], [s * 10.4, 3.72, 10.1]);
}

const round = g => new THREE.LatheGeometry(new THREE.SplineCurve(g.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1]))).getPoints(26).map(p => p.set(Math.max(0, p.x), p.y)), 30);
const pot = (m, x, y, z, s = 1, g = [[0, 0], [.13, .01], [.2, .08], [.22, .17], [.17, .27], [.1, .31], [.09, .35], [.14, .39], [.12, .39], [.07, .34]]) => put(m, round(g), x, y, z, 0, 0, 0, s);
const CHEMBU = [[0, 0], [.07, 0], [.12, .06], [.12, .13], [.07, .19], [.06, .22], [.1, .25]];
const LAMP = [[0, 0], [.13, .0], [.14, .03], [.05, .07], [.035, .12], [.05, .16], [.025, .2], [.025, .42], [.05, .45], [.12, .47], [.15, .5], [.13, .5], [.03, .48], [.03, .56], [.05, .6], [0, .68]];
function flame(x, y, z, s = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffb84a', fog: false })); m.scale.set(s, s * 2.4, s); m.position.set(x, y, z); m.visible = false; scene.add(m); return m; }
function strawMat(x0, x1, z0, z1, y) { box(M.weave, x0, y, z0, x1, y + .012, z1); }

function furnish() {
  M.mango = mat2('#dc9a2c');
  /* jagali */
  Q.swing = group(-6.2, 2.62, 11.75); for (const x of [-.55, .55]) for (const z of [-.2, .2]) { const c = part(M.iron, new THREE.CylinderGeometry(.012, .012, 1.55, 6), x, -.78, z, Q.swing); c.castShadow = true; } part(M.plank, boxGeo(1.35, .06, .55, .8), 0, -1.55, 0, Q.swing); box(M.wood, -7, 2.62, 11.5, -5.4, 2.74, 11.62); box(M.wood, -7, 2.62, 11.88, -5.4, 2.74, 12);
  put(M.brass, lathe(CHEMBU), 1.45, FL, 12.45, 0, 0, 0, 1.5); rod(M.brass, V(1.6, .75, 12.45), V(1.82, .93, 12.45), .025, .015);
  // yokes on the wall, plough leaning
  for (const y of [1.75, 2.1, 2.45]) { rod(M.wood, V(-5.5, y, 10.24), V(-4.1, y + .05, 10.24), .045); for (const x of [-5.25, -4.35]) rod(M.wood, V(x, y, 10.24), V(x, y - .2, 10.26), .018); }
  rod(M.wood, V(9.4, 1.02, 10.75), V(8.4, 2.5, 10.35), .045); rod(M.wood, V(9.4, 1.02, 10.75), V(9.75, 1.7, 10.4), .05);
  box(M.weave, 7.4, 1.02, 10.2, 8.2, 1.04, 10.85);
  // doors
  Q.door = [-1, 1].map(s => { const g = group(s * .66, FL + .06, 9.98), d = part(M.plank, boxGeo(.64, 1.86, .07, .9), -s * .33, .93, 0, g); for (const y of [.35, .95, 1.55]) part(M.carve, boxGeo(.6, .09, .1, 2.4), -s * .33, y, 0, g); const k = part(M.brass, new THREE.TorusGeometry(.06, .013, 8, 18), -s * .55, 1, .08, g); k.castShadow = false; return g; });
  Q.doorWall = { x0: -.7, x1: .7, z0: 9.9, z1: 10.1, y0: FL, y1: 2.5 }; walls.push(Q.doorWall);

  /* courtyard */
  pot(M.copper, 2.2, .33, -2, 1.9); pot(M.clay, -2.3, .33, -2.1, 1.5); pot(M.brass, -2.1, .33, 2, 1.1); solid(1.8, 2.6, -2.4, -1.6, 0, 1.1); solid(-2.7, -1.95, -2.5, -1.7, 0, 1);
  put(M.brass, new THREE.CylinderGeometry(.01, .01, .7, 5), 2.3, 2.95, 4.1); put(M.brass, lathe(LAMP), 2.3, 2.1, 4.1, 0, 0, 0, 1.1); Q.hang = flame(2.3, 2.69, 4.22, .9);
  box(M.wood, -5.75, FL, -4.9, -4.75, 1.05, -3.2, 1); strawMat(-5.7, -4.8, -4.85, -3.25, 1.05); // resting bench
  pot(M.copper, 5.1, FL, -4.7, 2.3); solid(4.6, 5.6, -5.2, -4.2, FL, 1.5); pot(M.brass, 5.3, FL, -3.5, 1.2); pot(M.brass, 5.45, FL, -3, .9);
  put(M.weave, new THREE.CylinderGeometry(.4, .4, .04, 26), 5.82, 1.7, 1.2, 0, 0, Math.PI / 2); put(M.weave, new THREE.CylinderGeometry(.33, .33, .04, 26), 5.82, 2.2, .75, 0, 0, Math.PI / 2);

  /* kitchen */
  box(M.mud, -2.7, FL, -9.65, 1, .98, -8.75, 1); Q.fires = [];
  for (const x of [-1.9, -.4]) { for (const s of [-1, 1]) box(M.mud, x + s * .3 - .09, .98, -9.5, x + s * .3 + .09, 1.24, -8.95); box(M.mud, x - .3, .98, -9.55, x + .3, 1.24, -9.42); put(M.black, new THREE.CircleGeometry(.2, 16), x, .99, -9.18, -Math.PI / 2); for (let i = 0; i < 3; i++) rod(M.bark, V(x - .12 + i * .12, 1.03, -9.25), V(x - .16 + i * .16, 1.05, -8.55), .032); Q.fires.push(x); }
  pot(M.iron, -1.9, 1.24, -9.2, 1.35); pot(M.copper, -.4, 1.24, -9.2, 1.45); put(M.clay, new THREE.CylinderGeometry(.21, .15, .03, 20), -1.9, 1.78, -9.2);
  for (let i = 0; i < 16; i++) rod(M.bark, V(-2.6 + (i % 6) * .11, .66 + (i / 6 | 0) * .1, -8.1), V(-2.6 + (i % 6) * .11 + rnd(.05), .66 + (i / 6 | 0) * .1, -7.3), .05); solid(-2.8, -1.9, -8.2, -7.2, FL, 1.5);
  Q.pipe = part(M.wood, new THREE.CylinderGeometry(.018, .022, .6, 8), .55, 1.02, -8.9); Q.pipe.rotation.z = 1.57;
  // buttermilk pot + kadagol with rope to a post
  box(M.wood, -1.3, FL, -5.84, -1.16, 2.5, -5.7); pot(M.clay, -1.23, FL, -6.35, 1.7); put(M.white, new THREE.CircleGeometry(.27, 24), -1.23, FL + .45, -6.35, -1.5708); Q.churn = group(-1.23, 1.9, -6.35); part(M.wood, new THREE.CylinderGeometry(.022, .022, 1.5, 8), 0, -.35, 0, Q.churn); for (let i = 0; i < 4; i++) { const f = part(M.wood, boxGeo(.03, .1, .16, 1), 0, -.95, 0, Q.churn); f.rotation.y = i * .785; } rod(M.rope, V(-1.23, 2.2, -5.8), V(-1.23, 2.2, -6.32), .012); rod(M.rope, V(-1.23, 1.6, -5.8), V(-1.23, 1.6, -6.32), .012); solid(-1.6, -.86, -6.75, -5.7, FL, 1.6);
  // round grinding stone (kadukal)
  put(M.stone, lathe([[0, 0], [.36, 0], [.4, .1], [.38, .3], [.3, .34], [.16, .3], [0, .22]]), 2.15, FL, -9.05); Q.grind = group(2.15, .92, -9.05); part(M.stone, lathe([[0, -.08], [.1, -.06], [.13, .02], [.12, .22], [.06, .3], [.05, .36], [0, .38]]), .05, 0, 0, Q.grind); solid(1.8, 2.5, -9.5, -8.65, FL, 1.4);
  // coconut grater
  box(M.wood, 2.55, FL, -6.35, 3.2, .74, -6.1); rod(M.iron, V(2.6, .74, -6.22), V(2.42, .95, -6.22), .018); put(M.iron, new THREE.CylinderGeometry(.055, .055, .008, 10), 2.4, .98, -6.22, 0, 0, 1); put(M.brass, new THREE.CylinderGeometry(.24, .2, .05, 22), 2.3, .63, -6.22); Q.coco = part(M.white, new THREE.SphereGeometry(.075, 14, 8, 0, 6.3, 0, 1.6), 2.36, 1, -6.22); Q.coco.rotation.z = 1.4; part(M.bark, new THREE.SphereGeometry(.084, 14, 8, 0, 6.3, 0, 1.55), 0, .004, 0, Q.coco);
  // shelf of vessels, banana leaves for the meal
  for (const y of [1.3, 1.85]) { box(M.plank, 3.9, y, -9.65, 6, y + .05, -9.3); for (let i = 0; i < 6; i++) pot([M.brass, M.copper, M.clay, M.brass][(i + (y > 1.5)) % 4], 4.1 + i * .34, y + .05, -9.48, .62 - (i % 3) * .06, i % 2 ? CHEMBU.map(p => [p[0] * 1.3, p[1] * 1.3]) : undefined); }
  for (let i = 0; i < 3; i++) { const x = 6 + i * 1.15; box(M.plank, x - .22, FL, -7.7, x + .22, .67, -7.3); put(M.banana, new THREE.PlaneGeometry(.86, .4), x, FL + .015, -8.15, -Math.PI / 2); put(M.brass, lathe(CHEMBU), x + .5, FL, -8.25, 0, 0, 0, .8); }
  Q.meal = group(7.15, FL + .02, -8.15); part(M.white, new THREE.SphereGeometry(.13, 16, 8, 0, 6.3, 0, 1.57), 0, 0, 0, Q.meal).scale.y = .5; part(mat(null, { color: '#b4502a' }), new THREE.SphereGeometry(.035, 8, 6), -.24, .01, -.09, Q.meal); part(mat(null, { color: '#7c9a3a' }), new THREE.SphereGeometry(.05, 8, 6), -.13, .01, -.11, Q.meal).scale.y = .4; const pp = part(M.dough, new THREE.CylinderGeometry(.09, .09, .008, 18), .24, .02, -.04, Q.meal); pp.rotation.z = .1;

  /* prayer room */
  box(M.wood, -7.6, FL, -9.65, -5.4, 1.15, -8.8, 1); box(M.carve, -7.5, 1.15, -9.6, -5.5, 1.22, -8.85); for (const x of [-7.35, -5.65]) rod(M.brass, V(x, 1.2, -9), V(x, 2.35, -9), .035); put(M.carve, new THREE.ConeGeometry(1.25, .6, 4), -6.5, 2.65, -9.15, 0, .785, 0, 1, 1, .5);
  put(M.stone, new THREE.SphereGeometry(.07, 14, 10), -6.05, 1.28, -9.1);
  for (const x of [-7.05, -5.9]) put(M.brass, lathe(LAMP), x, 1.22, -9, 0, 0, 0, .8); Q.godf = [flame(-7.05, 1.65, -8.9), flame(-5.9, 1.65, -8.9)];
  put(M.brass, lathe([[0, .2], [.05, .19], [.09, .12], [.13, 0]]), -4.8, 2.35, -7.4); rod(M.brass, V(-4.8, 2.55, -7.4), V(-4.8, 3.2, -7.4), .008);

  /* paddy store */
  for (const [x, z, s] of [[-9, -4.2, 1], [-9, -2.3, .85]]) { put(M.weave, new THREE.CylinderGeometry(.75 * s, .68 * s, 1.75 * s, 26), x, FL + .875 * s, z); put(M.straw, new THREE.ConeGeometry(.85 * s, .4 * s, 26), x, FL + 1.93 * s, z); solid(x - .75, x + .75, z - .75, z + .75, FL, 2.4); }
  put(M.stone, lathe([[0, 0], [.34, 0], [.38, .3], [.34, .42], [.2, .42], [.13, .3], [0, .26]]), -8.4, FL, 1.5); solid(-8.75, -8.05, 1.15, 1.85, FL, 1.4); Q.onake = part(M.wood, lathe([[0, -.85], [.045, -.85], [.05, -.7], [.028, -.3], [.024, 0], [.028, .3], [.05, .7], [.045, .85], [0, .85]], 12), -8.4, 1.78, 1.5); part(M.iron, new THREE.CylinderGeometry(.052, .052, .07, 12), 0, -.83, 0, Q.onake);
  put(M.weave, new THREE.CylinderGeometry(.46, .4, .05, 26), -7.1, .66, 2.5); put(M.straw, new THREE.SphereGeometry(.34, 16, 8, 0, 6.3, 0, 1.2), -7.1, .5, 2.5, 0, 0, 0, 1, .7, 1); put(M.weave, new THREE.CylinderGeometry(.42, .42, .04, 26), -9.8, 1.9, .4, 0, 0, 1.57);
  for (let i = 0; i < 4; i++) put(mat2('#94754a'), new THREE.SphereGeometry(.34, 18, 12), -9.4 + (i % 2) * .75, .88, 3.4 + (i / 2 | 0) * .7, 0, i, 0, 1.05, .85, .75);

  /* bedroom */
  box(M.wood, 8.1, FL, 1.4, 9.7, 1.08, 4.3, 1); box(M.cloth, 8.18, 1.08, 1.5, 9.62, 1.2, 4.2); box(M.carve, 8.05, 1, 4.22, 9.75, 1.75, 4.34); for (const x of [8.12, 9.68]) for (const z of [1.45, 4.25]) put(M.wood, lathe([[0, 0], [.05, 0], [.06, .5], [.035, .8], [.05, 1.6], [.03, 2.05], [0, 2.1]], 12), x, FL, z); put(M.white, new THREE.SphereGeometry(.2, 14, 8), 8.9, 1.26, 3.9, 0, 0, 0, 2.4, .55, 1);
  Q.cradle = group(8.2, 3.1, -3); for (const s of [-.48, .48]) for (const d of [-.2, .2]) { const c = part(M.brass, new THREE.CylinderGeometry(.01, .01, 1.62, 5), s, -.8, d, Q.cradle); } part(M.carve, boxGeo(1.1, .06, .55, 2.4), 0, -1.88, 0, Q.cradle); for (const d of [-.27, .27]) { part(M.wood, boxGeo(1.12, .05, .04, 1), 0, -1.58, d, Q.cradle); for (let i = 0; i < 9; i++) part(M.wood, new THREE.CylinderGeometry(.015, .015, .28, 6), -.5 + i * .125, -1.73, d, Q.cradle); } for (const s of [-.56, .56]) part(M.carve, boxGeo(.05, .42, .56, 2.4), s, -1.7, 0, Q.cradle); part(M.cloth, boxGeo(1, .07, .46, 1.4), 0, -1.82, 0, Q.cradle);
  chest(7.4, FL, -5); chest(9.3, FL, -5);

  /* chavadi office */
  box(M.weave, -9.4, FL, 6.4, -6.4, FL + .012, 9.2); box(M.wood, -8.6, FL, 7.3, -7.5, .98, 8.1, 1); put(M.plank, boxGeo(1.12, .05, .84, .8), -8.05, 1.02, 7.7, .12); box(M.white, -8.3, 1.06, 7.5, -7.8, 1.09, 7.85); put(M.brass, lathe(LAMP), -9.4, FL, 5.6, 0, 0, 0, 1.4); chest(-9.2, FL, 9.4); for (const [x, c] of [[-8.6, '#2d5a4a'], [-6.9, '#7a3b24']]) { box(M.wood, x - .36, 1.75, 5.14, x + .36, 2.6, 5.19); box(mat2(c), x - .28, 1.84, 5.18, x + .28, 2.51, 5.2); put(mat2('#e0b04a'), new THREE.CircleGeometry(.15, 20), x, 2.2, 5.21); }

  /* upstairs: papad making */
  strawMat(-8.9, -5, 5.5, 7, UP); strawMat(-4.6, -2.6, 6.2, 8.4, UP); Q.papads = [];
  for (let i = 0; i < 15; i++) { const o = part(M.dough, new THREE.CylinderGeometry(.13, .13, .008, 20), -8.6 + (i % 5) * .78 + .1, UP + .02, 5.75 + (i / 5 | 0) * .48); o.visible = i < 6; Q.papads.push(o); }
  put(M.brass, new THREE.CylinderGeometry(.27, .22, .06, 24), -3.1, UP + .045, 6.75); Q.dough = []; for (let i = 0; i < 9; i++) Q.dough.push(part(M.dough, new THREE.SphereGeometry(.05, 10, 8), -3.1 + Math.cos(i * 2.1) * (i ? .13 : 0), UP + .1 + (i > 6 ? .06 : 0), 6.75 + Math.sin(i * 2.1) * (i ? .13 : 0)));
  put(M.plank, new THREE.CylinderGeometry(.24, .24, .04, 26), -3.2, UP + .04, 7.55); Q.disc = part(M.dough, new THREE.CylinderGeometry(.05, .05, .05, 24), -3.2, UP + .085, 7.55); Q.pin = part(M.wood, new THREE.CylinderGeometry(.024, .024, .44, 12), -3.2, UP + .11, 7.55); Q.pin.rotation.x = 1.57;
  chest(9.2, UP, 5.6); box(M.wood, .5, UP, 5.3, 3.2, UP + .42, 6, 1); strawMat(.5, 3.2, 5.3, 6, UP + .42); pot(M.clay, -9.4, UP, 9.4, 1.6);

  /* loft */
  for (const [x, z, s] of [[7.8, -7.1, 1], [8.3, -6.3, .8]]) put(M.straw, new THREE.SphereGeometry(.7, 18, 10, 0, 6.3, 0, 1.57), x, AT, z, 0, 0, 0, s, s * .65, s); solid(7.3, 8.9, -7.7, -5.7, AT, AT + 1);
  Q.mangoes = []; for (let i = 0; i < 6; i++) { const o = part(M.mango, new THREE.SphereGeometry(.065, 12, 10), 7.42 + rnd(.35), AT + .3 + rnd(.1), -7.4 + i * .13); o.scale.set(1, 1.3, .9); o.rotation.z = rnd(3); Q.mangoes.push(o); }
  Q.lid = chest(5.4, AT, -8.35, 1); pot(M.clay, 6.7, AT, -8.4, 1.3); pot(M.clay, 6.25, AT, -8.45, 1); pot(M.copper, 4.2, AT, -5.95, 1.7);
  Q.toys = group(5.4, AT + .42, -8.3); part(mat2('#c0392b'), lathe([[0, 0], [.012, .0], [.05, .08], [.045, .11], [.01, .13], [.01, .16]], 14), -.2, .02, 0, Q.toys); for (let i = 0; i < 5; i++) part(mat2(['#3f8fbf', '#d9a320', '#4f9a4a', '#c74b3a', '#f0ead8'][i]), new THREE.SphereGeometry(.022, 10, 8), i * .06, .03, .05 - (i % 2) * .07, Q.toys); part(M.white, boxGeo(.2, .01, .15, 1), .2, .03, -.07, Q.toys); Q.toys.visible = false;
}
const mats2 = {}; const mat2 = c => mats2[c] ||= mat(null, { color: c, roughness: .7 });
function chest(x, y, z, open) { box(M.wood, x - .5, y, z - .3, x + .5, y + .42, z + .3, 1); for (const s of [-.4, .4]) box(M.brass, x + s - .03, y, z - .305, x + s + .03, y + .43, z + .305); if (!open) { box(M.carve, x - .53, y + .42, z - .33, x + .53, y + .5, z + .33); return; } const g = group(x, y + .42, z - .33); part(M.carve, boxGeo(1.06, .08, .66, 2.4), 0, .04, .33, g); return g; }

function buildHouse() { floorsAndSteps(); shell(); roofs(); furnish(); eaveTiles(); }
