/* Tools: painted textures, a geometry collector, walls/roofs, and smooth "clay" shapes */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const scene = new THREE.Scene();
const extra = []; // per-frame hooks
/* height of the land: flat, then dunes and a slope into the sea */
let ghY = null, kdY = null; /* the country beyond the garden: ghatta.js */
const landY = (x, z) => { if (z < -60 && ghY) return ghY(x, z); if (x < -60 && kdY) return kdY(x, z); return land0(x, z); }, land0 = (x, z) => { if (z < 100) return 0; const s = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }; return .42 * s(100, 107, z) * (1 - s(108, 117, z)) * (.7 + .3 * Math.sin(x * .23)) - Math.max(0, z - 116) * .045 + .05 * Math.sin(x * .5 + z * .3) * s(104, 110, z); };
const walls = [], floors = [];          // what you bump into, what you stand on
const solid = (x0, x1, z0, z1, y0, y1) => walls.push({ x0, x1, z0, z1, y0, y1 });
const floor = (x0, x1, z0, z1, y, y2) => floors.push({ x0, x1, z0, z1, y, y2 }); // y2: ramp height at x1

function paint(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.encoding = THREE.sRGBEncoding; return t;
}
const speck = (g, w, h, n, cols, s0, s1, a = .25) => { for (let i = 0; i < n; i++) { g.globalAlpha = rnd(a); g.fillStyle = cols[rnd(cols.length) | 0]; const s = rnd(s0, s1); g.beginPath(); g.ellipse(rnd(w), rnd(h), s, s * rnd(.4, 1), rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1; };

/* Surfaces: photo-scanned (Poly Haven, ambientCG; CC0) and blended for this house. name.webp is colour, name_n.webp packs slope + roughness. */
const TX = {}, MAXA = 8;
async function loadTextures(tick) {
  const names = 'plaster lime soot oxide stone laterite plank wood carve tile under soil mud meadow bark areca straw weave cloth'.split(' '), all = [...names.flatMap(n => [n, n + '_n']), 'leaves', 'frond', 'banana', 'blades']; let k = 0;
  const get = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = 'tex/' + n + '.webp'; });
  await Promise.all(all.map(async n => { const i = await get(n).catch(() => get(n)), t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXA; if (!n.endsWith('_n')) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; TX[n] = t; tick(++k / all.length); }));
}
const M = {}; const mat = (tx, { ns, leafy, ...o } = {}, s = 1) => { const m = new THREE.MeshStandardMaterial({ roughness: .9, ...o }); if (tx) { m.map = TX[tx]; if (TX[tx + '_n']) { m.normalMap = TX[tx + '_n']; m.defines = { ...m.defines, PACKED: 1 }; m.roughness = 1; if (ns) m.normalScale.set(ns, ns); } } m.userData.s = s; return m; };
const std = o => new THREE.MeshStandardMaterial(o);
function makeMaterials() {
  const D = THREE.DoubleSide, leaf = (t, r, n) => { const m = mat(t, { alphaTest: .4, side: D, roughness: r }); m.defines = { ...m.defines, LEAFY: n }; return m; };
  Object.assign(M, {
    plaster: mat('plaster', {}, .32), lime: mat('lime', {}, .5), soot: mat('soot', {}, .32), oxide: mat('oxide', {}, .22), laterite: mat('laterite', {}, .62), wood: mat('wood', {}, 1.1), plank: mat('plank', {}, .75), carve: mat('carve', {}, 1.55),
    tile: mat('tile', {}, .8), under: mat('under', { side: THREE.BackSide }, .9), stone: mat('stone', {}, .7), mud: mat('mud', {}, .5), straw: mat('straw', {}, .9), weave: mat('weave', { side: D }, 1.5), cloth: mat('cloth', { side: D }, 1.4),
    brass: std({ color: '#c08a35', metalness: 1, roughness: .27 }), copper: std({ color: '#b3623c', metalness: 1, roughness: .33 }), iron: std({ color: '#262220', metalness: .6, roughness: .6 }),
    clay: std({ color: '#7d3d26', roughness: .8 }), black: std({ color: '#17110f', roughness: .75 }), white: std({ color: '#ece3cf', roughness: .8 }), rope: std({ color: '#9a8052', roughness: .95 }), dough: std({ color: '#d3b07a', roughness: .62 }),
    bark: mat('bark', {}, .8), areca: mat('areca', {}, 1), frond: leaf('frond', .55, 2), banana: leaf('banana', .62, 2), leaves: leaf('leaves', .5, 1), blades: leaf('blades', .8, 3)
  });
  for (const k in M) { M[k].userData.s ||= 1; M[k].name = k; } for (const k of ['oxide', 'wood', 'brass', 'copper', 'carve', 'stone']) M[k].defines = { ...M[k].defines, ROOM: 1 }; GI.soilT.value = TX.soil; GI.soilN.value = TX.soil_n; GI.medT.value = TX.meadow; GI.medN.value = TX.meadow_n; M.tile.shadowSide = D; for (const k of ['clay', 'copper', 'brass', 'iron']) { M[k].normalMap = TX.stone_n; M[k].normalScale.set(k === 'clay' ? .25 : .1, k === 'clay' ? .25 : .1); }
}

/* Collect static pieces by material, then merge: hundreds of parts, few draw calls */
const bag = new Map();
function put(m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
  if (!bag.has(m)) bag.set(m, []); bag.get(m).push(g); return g;
}
function merge(list) {
  const out = new THREE.BufferGeometry(); let n = 0; for (const g of list) n += g.attributes.position.count;
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  return out;
}
function flush() { for (const [m, l] of bag) { const g = merge(l), o = new THREE.Mesh(g, m); o.castShadow = m !== M.under; o.receiveShadow = true; scene.add(o); if (window.DUMP) DUMP.push([m.name || 'x', m.color.getHexString(), g.attributes.position.array]); } bag.clear(); }
function boxGeo(w, h, d, s, ox = 0, oy = 0, oz = 0) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz, nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); nx > .5 ? u.setXY(i, z * s, y * s) : ny > .5 ? u.setXY(i, x * s, z * s) : u.setXY(i, x * s, y * s); }
  return g;
}
/* box between two corners; hit=true also makes it solid */
function box(m, x0, y0, z0, x1, y1, z1, hit) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; put(m, boxGeo(x1 - x0, y1 - y0, z1 - z0, m.userData.s, cx, cy, cz), cx, cy, cz); if (hit) solid(x0, x1, z0, z1, y0, y1); }
const rod = (m, a, b, r, r2 = r, seg = 8) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return put(m, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
const beam = (m, a, b, w, h) => { const d = b.clone().sub(a), l = d.length(), g = boxGeo(w, h, l, m.userData.s); const o = new THREE.Object3D(); o.position.copy(a).add(b).multiplyScalar(.5); o.lookAt(b); o.updateMatrix(); g.applyMatrix4(o.matrix); put(m, g); };
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

/* wall along x ('x': fixed z=c) or z ('z': fixed x=c) with holes [a,b,y0,y1] */
function wall(ax, c, a0, a1, y0, y1, m, holes = [], t = .28) {
  const b = (p, q, r, s) => { if (q - p > .01 && s - r > .01) ax === 'x' ? box(m, p, r, c - t / 2, q, s, c + t / 2, 1) : box(m, c - t / 2, r, p, c + t / 2, s, q, 1); };
  let p = a0; for (const [h0, h1, r, s] of [...holes].sort((q, w) => q[0] - w[0])) { b(p, h0, y0, y1); b(h0, h1, y0, r); b(h0, h1, s, y1); p = h1; } b(p, a1, y0, y1);
}
function frame(ax, c, a, b, y0, y1, w = .16, d = .4, m = M.wood) {
  const B = (p, q, r, s, dd) => ax === 'x' ? box(m, p, r, c - dd / 2, q, s, c + dd / 2) : box(m, c - dd / 2, r, p, c + dd / 2, s, q);
  B(a - w, a, y0 - .02, y1 + w, d); B(b, b + w, y0 - .02, y1 + w, d); B(a - w * 1.6, b + w * 1.6, y1, y1 + w, d + .05); B(a - w, b + w, y0 - .04, y0 + .06, d + .04);
}
function win(ax, c, a, b, y0, y1, slats = true) {
  frame(ax, c, a, b, y0, y1, .09, .36); const n = Math.round((b - a) / .12);
  const B = (p, q, r, s, w) => ax === 'x' ? box(M.wood, p, r, c - w, q, s, c + w) : box(M.wood, c - w, r, p, c + w, s, q);
  for (let i = 1; i < n; i++) { const p = a + (b - a) * i / n; B(p - .017, p + .017, y0, y1, .02); }
  if (slats) for (let y = y0 + .14; y < y1 - .05; y += .16) B(a, b, y - .013, y + .013, .012);
  ax === 'x' ? solid(a, b, c - .1, c + .1, y0, y1) : solid(c - .1, c + .1, a, b, y0, y1);
}
/* convex roof plane. First two points are the eave. Adds tiles, underside and rafters */
function roof(pts, raft = .75) {
  const p = pts.map(q => V(...q)), U = p[1].clone().sub(p[0]).normalize(); let N = U.clone().cross(p[2].clone().sub(p[1])).normalize(); if (N.y < 0) N.negate();
  const W = N.clone().cross(U).normalize(); if (W.y < 0) W.negate();
  const uv = p.map(q => { const d = q.clone().sub(p[0]); return [d.dot(U), d.dot(W)]; }), top = [], ut = [], bot = [], ub = [];
  for (let i = 1; i < p.length - 1; i++) { let t = [0, i, i + 1]; const n = p[i].clone().sub(p[0]).cross(p[i + 1].clone().sub(p[0])); if (n.y < 0) t = [0, i + 1, i]; for (const k of t) { const q = p[k].clone().addScaledVector(N, .07); top.push(q.x, q.y, q.z); ut.push(uv[k][0] * .8, uv[k][1] * .8); bot.push(p[k].x, p[k].y, p[k].z); ub.push(uv[k][0] * .9, uv[k][1] * .9); } }
  const mk = (a, u, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); put(m, g); };
  mk(top, ut, M.tile); mk(bot, ub, M.under); eaves.push([p[0].clone(), U.clone(), W.clone(), N.clone(), p[1].distanceTo(p[0])]);
  const len = Math.min(...uv.map(q => q[0])), len2 = Math.max(...uv.map(q => q[0]));
  for (let u = len + .3; u < len2; u += raft) { const vs = []; for (let i = 0; i < uv.length; i++) { const a = uv[i], b = uv[(i + 1) % uv.length]; if ((a[0] - u) * (b[0] - u) < 0) vs.push(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); } if (vs.length < 2) continue; const v0 = Math.min(...vs), v1 = Math.max(...vs); if (v1 - v0 < .3) continue; const at = v => p[0].clone().addScaledVector(U, u).addScaledVector(W, v).addScaledVector(N, -.07); beam(M.wood, at(v0), at(v1), .07, .12); }
  beam(M.wood, p[0].clone().addScaledVector(N, -.02), p[1].clone().addScaledVector(N, -.02), .05, .16);
}
const eaves = [];
const ridge = (a, b) => { const p = V(...a), d = V(...b).sub(p), n = Math.ceil(d.length() / .36), low = p.y <= b[1]; for (let i = 0; i < n; i++) { const q = low ? i / n : 1 - i / n, e = low ? (i + 1.14) / n : 1 - (i + 1.14) / n; const A = p.clone().addScaledVector(d, q).add(V(0, .035, 0)), B = p.clone().addScaledVector(d, e).add(V(0, .035, 0)); rod(M.clay, A, B, .155, .125, 12); } };
/* the last two courses at every eave are modelled tiles, so the edge is scalloped */
function eaveTiles() {
  const sh = [], N = 10; for (let i = 0; i <= N; i++) { const x = i / N; sh.push([x * .3125 - .156, .03 * Math.pow(Math.max(0, Math.sin(x * Math.PI * 4 - .2) * .5 + .5), 1.3) + .045 * Math.exp(-(((x - .03) / .06) ** 2)) + .02 * Math.exp(-(((x - .5) / .07) ** 2))]); }
  const p = [], u = [], q = (a, b, c, d, ua, ub, uc, ud) => { for (const [v, w] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]]) { p.push(...v); u.push(...w); } }, L = .4, t = .016;
  for (let i = 0; i < N; i++) { const [x0, y0] = sh[i], [x1, y1] = sh[i + 1], a = i / N * .25, b = (i + 1) / N * .25; q([x0, y0 + t, 0], [x1, y1 + t, 0], [x1, y1 - .01 + t, -L], [x0, y0 - .01 + t, -L], [a, 0], [b, 0], [b, .25], [a, .25]); q([x0, y0 - .012, 0], [x1, y1 - .012, 0], [x1, y1 + t, 0], [x0, y0 + t, 0], [a, 0], [b, 0], [b, .02], [a, .02]); q([x1, y1 - .012, 0], [x0, y0 - .012, 0], [x0, y0 - .02, -L], [x1, y1 - .02, -L], [a, 0], [b, 0], [b, .2], [a, .2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals();
  const l = []; for (const [a, U, W, N0, len] of eaves) for (let r = 0; r < 2; r++) for (let x = .156; x < len; x += .3125) { const m = new THREE.Matrix4().makeBasis(U, N0, W.clone().negate()), pos = a.clone().addScaledVector(U, x).addScaledVector(W, r * .3125 - .05 + rnd(-.012, .012)).addScaledVector(N0, .075 + rnd(.008) + r * .004); m.setPosition(pos); m.multiply(new THREE.Matrix4().makeRotationY(rnd(-.02, .02))); l.push(m); }
  const o = new THREE.InstancedMesh(g, M.tile, l.length), c = new THREE.Color(); l.forEach((m, i) => { o.setMatrixAt(i, m); const k = rnd(.72, 1.2); o.setColorAt(i, c.setRGB(k, k * rnd(.93, 1.03), k * rnd(.9, 1.03))); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o);
}

/* Smooth clay shapes: capsules melted together, then skinned (surface nets) */
function clay(prims, h = .03, k = .05) {
  const P = prims.map(([a, b, ra, rb, c]) => ({ a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, c: new THREE.Color(c) }));
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const [a, b, ra, rb] of prims) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i] - ra - .08, b[i] - rb - .08); hi[i] = Math.max(hi[i], a[i] + ra + .08, b[i] + rb + .08); }
  const ds = new Float32Array(P.length);
  const F = (x, y, z) => { let r = 9; for (let i = 0; i < P.length; i++) { const p = P[i], px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], d = p.d, dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; const t = dd ? Math.max(0, Math.min(1, (px * d[0] + py * d[1] + pz * d[2]) / dd)) : 0; const q = ds[i] = Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (p.ra + (p.rb - p.ra) * t); const e = Math.max(k - Math.abs(r - q), 0) / k; r = Math.min(r, q) - e * e * k * .25; } return r; };
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), f = new Float32Array(n[0] * n[1] * n[2]), I = (i, j, l) => i + n[0] * (j + n[1] * l);
  for (let l = 0; l < n[2]; l++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[I(i, j, l)] = F(lo[0] + i * h, lo[1] + j * h, lo[2] + l * h);
  const id = new Int32Array(f.length).fill(-1), pos = [], nor = [], col = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < n[2] - 1; l++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = f[I(i + (c & 1), j + (c >> 1 & 1), l + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let s = [0, 0, 0], q = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); for (let d = 0; d < 3; d++) s[d] += (a >> d & 1) + t * ((b >> d & 1) - (a >> d & 1)); q++; }
    const x = lo[0] + (i + s[0] / q) * h, y = lo[1] + (j + s[1] / q) * h, z = lo[2] + (l + s[2] / q) * h; id[I(i, j, l)] = pos.length / 3; pos.push(x, y, z);
    const e = .006, g = V(F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), F(x, y, z + e) - F(x, y, z - e)).normalize(); nor.push(g.x, g.y, g.z);
    F(x, y, z); let r = 0, gg = 0, b = 0, w = 0; for (let c = 0; c < P.length; c++) { const a = Math.exp(-ds[c] * 130); r += P[c].c.r * a; gg += P[c].c.g * a; b += P[c].c.b * a; w += a; } col.push(r / w, gg / w, b / w);
  }
  for (let l = 1; l < n[2] - 1; l++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = f[I(i, j, l)] < 0; const Q = (b, p) => { if (a === b) return; const [A, B, C, D] = p; a ? idx.push(A, B, C, A, C, D) : idx.push(A, C, B, A, D, C); }; Q(f[I(i + 1, j, l)] < 0, [id[I(i, j - 1, l - 1)], id[I(i, j, l - 1)], id[I(i, j, l)], id[I(i, j - 1, l)]]); Q(f[I(i, j + 1, l)] < 0, [id[I(i - 1, j, l - 1)], id[I(i - 1, j, l)], id[I(i, j, l)], id[I(i, j, l - 1)]]); Q(f[I(i, j, l + 1)] < 0, [id[I(i - 1, j - 1, l)], id[I(i, j - 1, l)], id[I(i, j, l)], id[I(i - 1, j, l)]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const o = new THREE.Mesh(g, clayMat); o.castShadow = o.receiveShadow = true; return o;
}
const clayMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
/* a movable part */
function part(m, geo, x = 0, y = 0, z = 0, parent = scene) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
const group = (x, y, z, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

/* ground kept clear round the carved house */
const MANEY = (x, z) => (x > -31 && x < -20 && z > 75 && z < 83.6) || (x > -21 && x < -1 && Math.abs(z - (x < -14 ? 81.6 + (x + 14) * .3 : 81.6)) < 1.5) || (x > -46.5 && x < -14.6 && z > 52.6 && z < 75.4) || (x > -16 && x < -1 && Math.abs(z - 64) < 1.7) || (x > 14.6 && x < 23.6 && z > 8 && z < 17) || Math.hypot(x + 20.2, z - 5.9) < 2.6 || Math.hypot(x + 18.4, z - 3.5) < 1.5 || (x > -26.3 && x < -21.5 && z > 5.6 && z < 8.6) || Math.hypot(x + 17.4, z - 22.6) < 2.9 || Math.hypot(x - 5.1, z - 33.2) < 1.5 || Math.hypot(x - 15.8, z - 92.5) < 6 || Math.hypot(x + 38, z + 35) < 7;
