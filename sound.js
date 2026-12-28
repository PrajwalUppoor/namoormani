/* Everything you hear. Effects are synthesised here; voices come from the voice/ folder, or the viewer's device if a clip is missing. */
let ac, out, room, roomIn, nb, snd = true, talkOn = true, where = null; const lp = {};
function audio() {
  if (ac) return; try {
    ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = snd ? .6 : 0;
    const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 5; out.connect(cmp).connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // room echo: louder indoors, long and hollow at the well
    const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < q.length; i++) { y += ((Math.random() * 2 - 1) - y) * .35; q[i] = y * Math.pow(1 - i / q.length, 4.5); } }
    room = ac.createConvolver(); room.buffer = ir; roomIn = ac.createGain(); roomIn.gain.value = 0; roomIn.connect(room).connect(out);
    const loop = (k, f, q, ty, pos) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; b.type = ty; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g); g.connect(pos ? pan(pos, 2) : out); s.start(0, Math.random() * 2); lp[k] = { g: g.gain, f: b.frequency }; };
    loop('rain', 2600, .3, 'bandpass'); loop('roof', 520, .7, 'bandpass'); loop('wind', 420, .5, 'lowpass'); loop('palm', 3200, .6, 'bandpass'); loop('sea', 170, .4, 'lowpass'); loop('fire', 650, .4, 'lowpass', [-1.2, 1.2, -9]);
  } catch (e) { ac = null; }
}
function pan(p, ref = 2.5) { const n = ac.createPanner(); n.panningModel = 'equalpower'; n.distanceModel = 'inverse'; n.refDistance = ref; n.rolloffFactor = 1.3; if (n.positionX) { n.positionX.value = p[0]; n.positionY.value = p[1]; n.positionZ.value = p[2]; } else n.setPosition(...p); n.connect(out); n.connect(roomIn); return n; }
function near(p, fn, ref) { if (!ac) return; const w = where; where = pan(p.toArray ? p.toArray() : p, ref); try { fn(); } finally { where = w; } }
const put2 = n => { if (where) n.connect(where); else { n.connect(out); n.connect(roomIn); } };
function tone(f, dur, vol, o = {}) {
  if (!ac || !snd) return; const t = ac.currentTime + (o.at || 0), s = ac.createOscillator(), g = ac.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(o.a || .03, dur / 3)); g.gain.exponentialRampToValueAtTime(.0004, t + dur); if (o.vib) { const v = ac.createOscillator(), a = ac.createGain(); v.frequency.value = o.vib; a.gain.value = f * .03; v.connect(a).connect(s.frequency); v.start(t); v.stop(t + dur); }
  let n = s; if (o.lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.lp; b.Q.value = 4; n.connect(b); n = b; } n.connect(g); put2(g); s.start(t); s.stop(t + dur + .05);
}
function hiss(dur, f, vol, q = 1, at = 0, to) { if (!ac || !snd) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(b).connect(g); put2(g); s.start(t, Math.random() * 2); s.stop(t + dur + .02); }
/* a throat: buzzing source shaped by mouth resonances */
function throat(f0, f1, dur, vol, form, vib = 5) { if (!ac || !snd) return; const t = ac.currentTime, s = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), va = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f0 * .9, t); s.frequency.linearRampToValueAtTime(f1, t + dur * .3); s.frequency.linearRampToValueAtTime(f0 * .8, t + dur); v.frequency.value = vib; va.gain.value = f0 * .025; v.connect(va).connect(s.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .18); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); for (const [a, b, q, k] of form) { const n = ac.createBiquadFilter(), m = ac.createGain(); n.type = 'bandpass'; n.Q.value = q; n.frequency.setValueAtTime(a, t); n.frequency.linearRampToValueAtTime(b, t + dur * .35); m.gain.value = k; s.connect(n).connect(m).connect(g); } put2(g); s.start(t); v.start(t); s.stop(t + dur + .05); v.stop(t + dur); }
const S = {
  // bare feet on: polished floor, wooden boards, earth, grass
  step: s => { if (s === 'wood') { tone(105, .11, .2, { to: 62 }); hiss(.05, 480, .1); if (Math.random() < .12) S.creak(); } else if (s === 'floor') { hiss(.06, 260, .16); hiss(.035, 1500, .025, 1, .01); } else if (s === 'grass') hiss(.16, 2400, .055, .7, 0, 1200); else hiss(.1, 620, .11, .7); if (rain > .4 && s !== 'wood' && s !== 'floor') hiss(.13, 900, .13, 1.4, .02, 2200); },
  wood: () => { tone(150, .09, .22, { type: 'triangle', to: 80 }); hiss(.05, 900, .1); },
  crank9: () => near([-26.7, .8, 78.1], () => { for (let i = 0; i < 7; i++) hiss(.07, 300 + (i % 2) * 90, .5, 2, i * .11); tone(92, .8, .07, { type: 'sawtooth' }); }, 5), horn9: () => near([-25.4, .8, 78.1], () => { for (const f of [392, 494]) tone(f, .75, .11, { type: 'sawtooth', a: .02 }); }, 6),
  bell: (v = .1) => { for (const [f, d] of [[1850, 1.6], [2790, 1.1], [4100, .6], [5320, .35]]) tone(f, d, v / (f / 1500), { a: .003 }); },
  cowbell: (v = .06) => { for (const [f, d] of [[610, .35], [925, .28], [1480, .16]]) tone(f, d, v * 600 / f, { type: 'triangle', a: .002 }); },
  moo: (p = 1, v = .2) => near((p > 1.5 ? Q.calf : Q.gauri).position, () => throat(118 * p, 150 * p, p > 1.5 ? .9 : 1.9, v * 11, [[260 * (p > 1.5 ? 1.7 : 1), 430 * (p > 1.5 ? 1.7 : 1), 5, 1], [700, 980, 7, .45], [2100, 2300, 8, .12]]), 4),
  creak: () => { const f = rnd(380, 520); for (let i = 0; i < 5; i++) tone(f * (1 + i * .05), .035, .035, { type: 'sawtooth', lp: 1600, at: i * .03 }); },
  splash: () => { hiss(.5, 700, .42, .6, 0, 1900); hiss(1, 2200, .14, .6, .08); for (let i = 0; i < 7; i++) S.drip(.15 + i * rnd(.09, .16)); }, drip: (at = 0, v = .07) => { const f = rnd(700, 1500); tone(f, .07, v, { to: f * 1.9, at, a: .004 }); }, gulp: () => { for (let i = 0; i < 3; i++) tone(190, .13, .16, { to: 420, at: i * .42 }); },
  thud: () => { tone(90, .18, .55, { to: 42 }); hiss(.08, 420, .22); }, crunch: () => { for (let i = 0; i < 4; i++) hiss(.03, rnd(1800, 4200), .16, 2, i * .035); }, swish: () => { hiss(.24, 420, .16, .9, 0, 900); S.drip(.05, .03); }, blow: () => hiss(.5, 520, .2, .6, 0, 850),
  bird: () => near([P.x + rnd(-16, 16), 7, P.z + rnd(-16, 16)], () => { const f = rnd(1900, 3600), n = 2 + rnd(5) | 0, k = rnd(.09, .2); for (let i = 0; i < n; i++) tone(f * rnd(.92, 1.1), k * .8, .07, { to: f * rnd(1.05, 1.45), at: i * k }); }, 6),
  koel: () => near([P.x + rnd(-20, 20), 9, P.z - 14], () => { for (let i = 0; i < 5; i++) { tone(820 + i * 55, .2, .09, { at: i * .8 }); tone(1000 + i * 75, .3, .11, { to: 1420 + i * 80, at: i * .8 + .2 }); } }, 9),
  crow: () => near([P.x + rnd(-15, 15), 8, P.z + rnd(-15, 15)], () => { for (let i = 0; i < 3; i++) setTimeout(() => near([P.x + 9, 8, P.z], () => throat(430, 470, .3, .3, [[1150, 1300, 4, 1], [2100, 1900, 5, .6]], 38), 7), i * 460); }),
  cock: () => near([-14, 2, 9], () => { let t = 0; for (const [f, g, d] of [[620, 760, .17], [800, 860, .2], [900, 1180, .34], [1180, 640, .85]]) { setTimeout(() => near([-14, 2, 9], () => throat(f, g, d, 1.1, [[1300, 1700, 4, 1], [2700, 2900, 6, .5]], 9), 9), t * 1000); t += d + .03; } }),
  hen: p => near(p || [P.x, .3, P.z - 3], () => { for (let i = 0; i < 4; i++) tone(rnd(420, 560), .07, .07, { type: 'square', lp: 1300, at: i * .17 }); }),
  frog: () => near([28, 0, P.z + rnd(-15, 15)], () => { const f = rnd(210, 330); for (let i = 0; i < 9; i++) tone(f, .045, .26, { type: 'square', lp: 950, at: i * .06 }); }, 12),
  cricket: () => { const f = rnd(4100, 4700); near([P.x + rnd(-9, 9), .3, P.z + rnd(-9, 9)], () => { for (let i = 0; i < 4; i++) tone(f, .035, .045, { at: i * .047 }); }, 4); },
  thunder: () => { const k = rnd(.5, 2); hiss(3.4, 150, 1.6, .5, k, 48); hiss(1.1, 85, 1.6, .5, k + .1); hiss(2.8, 70, .6, .5, k + 1.1); },
  chande: () => near([-70, 3, -40], () => { [0, .18, .36, .54, .63, .72, .9, 1.08, 1.17, 1.26, 1.44, 1.8, 1.98, 2.07, 2.16, 2.34].forEach((t, i) => { const a = i % 5 === 0; tone(a ? 330 : 520, .12, a ? .5 : .33, { to: a ? 250 : 470, at: t, a: .002 }); hiss(.03, 2500, .2, 1, t); }); }, 30),
  temple: () => near([60, 8, -50], () => { for (let i = 0; i < 5; i++) for (const [f, d] of [[610, 3], [1220, 1.9], [1790, 1.1]]) tone(f, d, .4 * 600 / f, { at: i * 1.5, a: .004 }); }, 24),
  lull: () => { [392, 440, 392, 330, 349, 330, 294, 262].forEach((f, i) => tone(f, .62, .035, { at: i * .5, a: .12, vib: 5 })); },
  good: () => { [523, 659, 784].forEach((f, i) => tone(f, .8, .05, { at: i * .12 })); }
};
/* the world around you, called every frame */
let flash = 0; const due = {}; function ev(k, a, b, fn) { if (due[k] === undefined) due[k] = clock + rnd(a * .3, b * .6); if (clock > due[k]) { due[k] = clock + rnd(a, b); fn(); } }
function surface() { if (P.x < -60 && P.z > -60) return P.y > 2.2 ? 'floor' : 'earth'; if (P.y > 2) return 'wood'; if (P.y > .32) return 'floor'; if (inShed(P.x, P.z)) return 'earth'; return (Math.abs(P.x) < 14 && P.z > -12 && P.z < 27) || Math.abs(P.x) < 1.6 ? 'earth' : 'grass'; }
function soundscape(dt) {
  if (!ac) return; const l = ac.listener, c = cam.position, f = V(0, 0, -1).applyQuaternion(cam.quaternion); if (l.positionX) { l.positionX.value = c.x; l.positionY.value = c.y; l.positionZ.value = c.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(c.x, c.y, c.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  const atWell = st && st.k === 'well', gust = .5 + .5 * Math.sin(clock * .21) * Math.sin(clock * .13 + 1), out1 = 1 - inside, garden = clamp((-P.z - 11) / 14, 0, 1); roomIn.gain.value = atWell ? .85 : .06 + inside * .3; const duck = speaking ? .55 : 1;
  lp.rain.g.value = rain * (.2 * out1 + .05) * duck; lp.roof.g.value = rain * inside * (P.y > 2 ? .85 : .5) * duck; lp.wind.g.value = (.02 + .05 * gust) * (.35 + .65 * out1); lp.palm.g.value = (.004 + .02 * gust) * (.3 + garden) * out1; lp.sea.g.value = .05 * (.45 + .55 * Math.sin(clock * .6)) * out1; lp.fire.g.value = fire * .5;
  flash = Math.max(0, flash - dt * 4); if (mode === 'title' || !snd) return;
  if (Math.hypot(P.x + 1, P.z + 9) < 8 && P.y < 2) ev('crack', .08, .4, () => near([-1.2, 1.2, -9], () => hiss(.025, rnd(1500, 5000), .28, 3)));
  if (rain > .4) { ev('thunder', 14, 38, () => { flash = calm ? 0 : 1; S.thunder(); }); ev('frog', .9, 3.5, S.frog); if (inside > .3 && P.y < 2) ev('drip', .12, .5, () => near([rnd(-2, 2), .4, rnd(-2, 2)], () => S.drip(0, .06))); }
  else if (time < 3) { ev('bird', 1.2, 5, S.bird); ev('koel', 18, 45, S.koel); ev('crow', 14, 40, S.crow); if (time === 0) ev('cock', 14, 34, S.cock); }
  if (time > 1) { ev('cr1', .25, .6, S.cricket); if (time === 3) { ev('cr2', .3, .8, S.cricket); ev('chande', 7, 13, S.chande); } else ev('temple', 26, 50, S.temple); }
  ev('moo', 22, 48, () => S.moo(Math.random() < .3 ? 1.9 : 1, .13));
}

/* ---------- voices ---------- */
let speaking = null, ctts = null, cttsNo = false, src = null, spokeN = 0; const buf = {};
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
const WHOSE = { abbi: ['stove', 'churn', 'grind', 'coco', 'eat', 'cradle', 'lamp', 'well', 'paddy', 'bisi', 'meeu', 'nofire', 'sippi', 'shavige', 'semige', 'kadubu'] };
const VO = new Map(); { for (const w of ['abbi', 'ajji']) TALK[w].forEach((l, i) => VO.set(l[0], [`${w}-${i + 1}`, w])); VO.set(TALK.dough[2][0], ['dough-3', 'ajji']); for (const k in DO) if (DO[k][2]) VO.set(DO[k][2], ['do-' + k, WHOSE.abbi.includes(k) ? 'abbi' : 'ajji']); for (const k in OLD) VO.set(OLD[k][2], ['old-' + k, 'ajji']); VO.set(L.hello[0], ['hello', 'ajji']); VO.set(L.alldone[0], ['alldone', 'ajji']); }
const KN = () => { try { const v = speechSynthesis.getVoices().filter(v => /^kn/i.test(v.lang)); return v.length ? v : null; } catch (e) { return null; } }; try { speechSynthesis.getVoices(); } catch (e) { }
if (window.claude?.use) window.claude.use('tts').then(async t => { if (!t) return; const l = await t.languages?.().catch(() => null); if (l && l.some(x => /^kn/i.test(x))) ctts = t; }).catch(() => { });
function shush() { spokeN++; speaking = null; try { src?.stop(); } catch (e) { } src = null; try { speechSynthesis.cancel(); } catch (e) { } if (ctts?.active()) ctts.stop().catch(() => { }); }
function begun(w) { speaking = w; const p = Q[w]; if (p) p.look = Math.max(p.look || 0, 3); }
async function speak(text) {
  const m = VO.get(text); shush(); if (!m || !snd || !talkOn || !ac) return; const id = spokeN, [key, w] = m, f = VOICES[key], same = f && f.h === hash(text), over = () => { if (id === spokeN) { speaking = null; capT = Math.min(capT, 1.6); } };
  capT = Math.max(capT, 20);
  const file = async () => { const b = buf[key] ||= await ac.decodeAudioData(await (await fetch(`voice/${key}.mp3`)).arrayBuffer()); if (id !== spokeN) return; src = ac.createBufferSource(); src.buffer = b; const g = ac.createGain(); g.gain.value = 1.5; const p = Q[w], d = p ? Math.hypot(p.position.x - cam.position.x, p.position.z - cam.position.z) + Math.abs(p.position.y - P.y) : 99; src.connect(g); if (d < 7) g.connect(pan([p.position.x, p.position.y + .75, p.position.z], 3)); else { g.connect(out); g.connect(roomIn); } src.onended = over; begun(w); src.start(); };
  const quiet = () => { if (id === spokeN) capT = Math.min(capT, 7); };
  try {
    /* our own clip first, so every visitor hears the same voice; the device's voice only if the clip fails */
    if (same) try { return await file(); } catch (e) { if (id !== spokeN) return; }
    const all = KN(), man = v => /gagan|knm|\bmale\b/i.test(v.name + ' ' + v.voiceURI) && !/female/i.test(v.name), kn = all;
    if (kn && kn.length) { const u = new SpeechSynthesisUtterance(text); u.lang = 'kn-IN'; u.voice = kn.find(v => !man(v)) || kn[0]; u.pitch = { abbi: 1.08, ajji: .82 }[w]; u.rate = { abbi: 1, ajji: .82 }[w]; u.onstart = () => id === spokeN && begun(w); u.onend = over; u.onerror = () => id === spokeN && (same ? file().catch(quiet) : quiet()); speechSynthesis.speak(u); return; }
    if (ctts && !cttsNo) { try { begun(w); await ctts.speak(text, { language: 'kn', rate: w === 'abbi' ? 1 : .88, voice: { abbi: 'airy', ajji: 'buttery' }[w] }); return over(); } catch (e) { speaking = null; if (e?.code === 'not_granted') { cttsNo = true; talkOn = false; return quiet(); } if (e?.code === 'stopped' || id !== spokeN) return quiet(); } }
    if (cttsNo) return quiet(); if (same) return await file(); quiet();
  } catch (e) { quiet(); }
}
