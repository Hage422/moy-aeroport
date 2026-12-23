// sim.js — the game itself: arrivals, taxiing, services, vehicles, patience, take-off, win and loss. No drawing here.
let G = null;                                                 // the running level (null in menus)
const rand = (a, b) => a + Math.random() * (b - a);
const planeLen = p => TYPES[p.T].L;
// The landing icon (red hexagon at the bottom edge above the landing runway) blinks like in the original: hard on and off, lit for 0.5 s, dark for 0.5 s,
// no fading and no pulsing. Measured on the original's screen recording (two flights, 30 frames per second): the first lit phase starts 9.1 s before the
// plane is spawned, the next ones 8.1, 7.1 … 0.1 s before it (so they keep step with the «РЕЙС» countdown), and the icon vanishes the very instant
// the plane is spawned, even in the middle of a lit phase (the plane itself shows up on the screen about 0.8 s later).
const WARN_LEAD = 9.1;
const landingIconLit = () => {
  const g = G, e = g && !g.over && g.sched[g.si];
  return !!e && e.warned && (WARN_LEAD - (e.t - g.t)) % 1 < 0.5;
};
const HOLD_TURN = 135;                                        // «hold out» levels: even a perfectly served plane needs 90–135 s from the landing to the take-off, so a flight that lands later than this before the end does not count for the stars
// The landing sound is one long sample that ends with the touch-down, so it has to start well before the plane appears (see audio.js).
const landV = ls => 430 - 70 * ls / LAND.sTouch;                // speed of a landing plane before the touch (see stepLand)
const timeToTouch = ls => ls >= LAND.sTouch ? 0 : LAND.sTouch / 70 * Math.log(landV(ls) / 360);   // seconds until the wheels touch, from path position ls
const SVC_VEH = { deboard: ['stairs', 'bus'], board: ['stairs', 'bus'], baggage: ['train'], fuel: ['fuel'], catering: ['cater'] };
const TURN_RATE = 1.7, TAXI_V = 185, PUSH_V = 55;

const ARR_LEN = {};                                           // length of the arrival route to every stand (parking assistant)
STANDS.forEach(s => { ARR_LEN[s.id] = routeArrive(s)[0].path.len; });

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function makeSchedule(def, diff) {
  const livs = shuffle(LIVERIES.map((_, i) => i)), out = [];
  if (def.hold) {                                              // «hold out» level: flights keep coming until the time is up; the sizes follow the proportions of the plan, dealt from a shuffled bag so the mix stays even
    const bag = []; let t = def.first;
    for (let i = 0; ; i++) {
      if (i) t += Math.max(8, rand(def.gap[0], def.gap[1]) * DIFF_GAP[diff]);
      if (!bag.length) { ['S', 'M', 'L'].forEach(k => { for (let j = 0; j < def.plan[k]; j++) bag.push(k); }); if (!bag.length) bag.push('S'); shuffle(bag); }
      out.push({ t, T: bag.pop(), liv: livs[i % livs.length], warned: false });
      if (t >= def.hold) { out[i].t = Math.max(t, def.hold + 12); break; }     // the last one lands after the end and never comes (no warning, no sound), but «РЕЙС» always has a flight to count to
    }
    return out;
  }
  const types = [];
  ['S', 'M', 'L'].forEach(k => { for (let i = 0; i < def.plan[k]; i++) types.push(k); });
  shuffle(types);
  let t = def.first;
  types.forEach((T, i) => { if (i) t += rand(def.gap[0], def.gap[1]) * DIFF_GAP[diff]; out.push({ t, T, liv: livs[i % livs.length], warned: false }); });
  return out;
}

function newGame(n) {
  const def = LEVEL_DEFS[n - 1], diff = SAVE.set.diff;
  const g = {
    n, def, diff, upg: Object.assign({}, SAVE.upg), t: 0, over: null, overT: 0, money: SAVE.money, earned: 0, score: 0,
    left: { S: def.plan.S || 0, M: def.plan.M || 0, L: def.plan.L || 0 }, planes: [], vehicles: [], stands: {}, bridges: {},
    waiting: null, holdOwner: null, beaconLeft: 5, nextId: 1, vid: 1, sel: null, picker: null, toast: null, si: 0, winT: -1, hint: '', lastTake: 0, anim: 0, glow: null, takeSndT: 0, takeSndEnd: 0, served: 0,
  };
  g.sched = makeSchedule(def, diff);
  g.lastArr = g.sched.length ? g.sched[g.sched.length - 1].t : 0;
  STANDS.forEach(s => { g.stands[s.id] = null; if (s.kind === 'jet') g.bridges[s.id] = { f: 0, tgt: 0 }; });
  G = g; return g;
}

// «РЕЙС» in the top bar, as in the original: seconds left until the next plane comes in (0 = it is just being spawned below the screen),
// then at once the time to the one after it. null = no more flights in this level. A pause stops it (g.t stands still), a radio beacon adds 9 s.
function nextFlightIn() {
  const g = G, e = g && g.sched[g.si];
  return e ? Math.max(0, e.t - g.t) : null;
}
// «продержаться» levels: seconds until the level is passed (the green timer in the bar); null on the other levels
function holdLeft() {
  const g = G;
  return g && g.def.hold ? Math.max(0, g.def.hold - g.t) : null;
}

// ---- stepping ---------------------------------------------------------------------------------
function stepGame(dt) {
  const g = G; if (!g) return;
  g.anim += dt;
  if (g.over) { g.overT += dt; return; }
  g.t += dt;
  if (g.def.hold && g.t >= g.def.hold) { winGame(); return; }  // the green timer has run out: the level is passed, nothing that happens on the airfield now can lose it
  if (g.toast) { g.toast.t -= dt; if (g.toast.t <= 0) g.toast = null; }
  if (g.picker && g.picker.flash > 0) g.picker.flash -= dt;

  const e = g.sched[g.si];                                   // next landing
  if (e) {
    if (!e.warned && g.t >= e.t - WARN_LEAD) e.warned = true;  // the red blinking icon announces a landing; no beep (the player asked to remove it)
    if (!e.snd && g.t >= e.t + timeToTouch(0) - SND.LAND_PRE) { e.snd = true; e.sndH = SND.landing(e.t + timeToTouch(0) - g.t); }   // the engine sound of the approach
    if (g.t >= e.t) {
      const busy = g.waiting || g.planes.some(p => p.st === 'land');
      if (busy && g.upg.beacon && g.beaconLeft > 0) {          // radio beacon: the runway is not free yet, postpone this landing (the icon keeps blinking: 9 s are whole blink periods, so the rhythm goes on)
        g.beaconLeft--; e.t += 9; e.snd = false; if (e.sndH) SND.stopLong(0.15, e.sndH); e.sndH = null; SND.play('beacon');
        g.toast = { text: 'Радиомаяк отложил посадку · осталось ' + g.beaconLeft, t: 3 };
      } else { spawnLanding(e); g.si++; }
    }
  }

  for (const p of g.planes) {
    switch (p.st) {
      case 'land': stepLand(p, dt); break;
      case 'taxiIn': case 'depart': stepLegs(p, dt); break;
      case 'parked': stepParked(p, dt); break;
      case 'hold': stepHold(p, dt); break;
      case 'takeoff': stepTakeoff(p, dt); break;
    }
    if (g.over) return;
  }
  g.planes = g.planes.filter(p => p.st !== 'gone');
  if (g.sel && !g.planes.includes(g.sel)) g.sel = null;

  for (const v of g.vehicles) stepVehicle(v, dt);
  g.vehicles = g.vehicles.filter(v => !v.dead);
  for (const id in g.bridges) { const b = g.bridges[id]; b.f = clamp(b.f + (b.tgt ? 1 : -1) * dt / 1.3, 0, 1); }

  if (!g.def.hold && g.left.S + g.left.M + g.left.L === 0 && g.si >= g.sched.length) {
    g.winT = g.winT < 0 ? 0 : g.winT + dt;
    if (g.winT > 1.4) winGame();
  }
  updateHint();
}

function takeSound() {                                       // the take-off sound is one fixed sample that starts a moment (0.3 s) after the roll begins, as in the original; a take-off during it stays silent (as in the original)
  const g = G; if (g.t < g.takeSndEnd) return;
  g.takeSndT = g.t + SND.TAKE_DELAY; g.takeSndEnd = g.takeSndT + SND.TAKE_LEN; SND.takeoff(SND.TAKE_DELAY);
}

function resumeSounds() {                                    // a pause cuts the long sounds: bring back those that should still be playing
  const g = G; if (!g || g.over) return;
  const e = g.sched[g.si];
  if (e && e.snd) e.sndH = SND.landing(e.t + timeToTouch(0) - g.t);
  for (const p of g.planes) if (p.st === 'land' && !p.touched) p.sndH = SND.landing(timeToTouch(p.ls));
  if (g.t < g.takeSndEnd) SND.takeoff(g.takeSndT - g.t);
}

function spawnLanding(e) {
  const p = { id: G.nextId++, T: e.T, liv: e.liv, st: 'land', x: 2155, y: 1450, hd: 0, alt: 1, v: 430, ls: 0, stand: null, svcIdx: 0, svc: null, patience: 0,
    pmax: G.def.patience * DIFF_PATIENCE[G.diff], legs: null, li: 0, ls2: 0, tPark: 0, ready: false, touched: false, freed: false, holdT: 0, sndH: e.sndH || null };
  G.planes.push(p); return p;
}

function stepLand(p, dt) {
  const path = LAND.path, sT = LAND.sTouch, sC = LAND.sCurve, len = path.len;
  let v = p.ls < sT ? lerp(430, 360, p.ls / sT) : p.ls < sC ? lerp(360, 150, (p.ls - sT) / (sC - sT)) : 150;
  v = Math.max(10, Math.min(v, Math.sqrt(2 * 150 * Math.max(0, len - p.ls))));
  p.ls = Math.min(len, p.ls + v * dt); p.v = v;
  const q = pathAt(path, p.ls); p.x = q[0]; p.y = q[1]; p.hd = q[2];
  p.alt = p.ls < sT ? clamp((sT - p.ls) / (sT - LAND.sScreen), 0, 1) : 0;
  if (!p.touched && p.ls >= sT) { p.touched = true; SND.touchdown(p.sndH); p.sndH = null; }
  const w = G.waiting;
  if (w && p.ls > sT && Math.hypot(p.x - w.x, p.y - w.y) < (planeLen(p) + planeLen(w)) * 0.5 * 0.88) { loseGame('crash', w, 'Самолёт не успел освободить полосу!'); return; }
  if (len - p.ls < 0.6) {
    p.st = 'waiting'; p.x = WAIT_SPOT.x; p.y = WAIT_SPOT.y; p.hd = WAIT_SPOT.hd; p.v = 0; G.waiting = p;
    if (G.upg.park) autoPark(p);
  }
}

function autoPark(p) {
  let best = null, bl = 1e9;
  STANDS.forEach(s => { if (!G.stands[s.id] && ARR_LEN[s.id] < bl) { bl = ARR_LEN[s.id]; best = s; } });
  if (best) sendToStand(p, best);
}

function sendToStand(p, s) {
  G.stands[s.id] = p; p.stand = s.id; p.st = 'taxiIn'; p.legs = routeArrive(s); p.li = 0; p.ls2 = 0; p.v = 0; p.holdRes = false;
  if (G.waiting === p) G.waiting = null;
  if (G.sel === p) G.sel = null;
}

// ---- moving along legs (taxi in, pushback, pivot, drive out) -----------------------------------
function isBlocked(p) {
  const hx = Math.sin(p.hd), hy = -Math.cos(p.hd), Lp = planeLen(p);
  for (const q of G.planes) {
    if (q === p || !(q.st === 'taxiIn' || q.st === 'depart' || q.st === 'waiting' || q.st === 'hold')) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), gap = (Lp + planeLen(q)) * 0.5 + 22;
    if (d > gap + 30 || d < 1) continue;
    if ((dx * hx + dy * hy) / d < 0.55) continue;                         // not in front of us
    if (Math.abs(angDiff(p.hd, q.hd)) > 1.2) continue;                     // oncoming or crossing: let them pass
    if (d < gap) return true;
  }
  return false;
}
const _tmp = [0, 0, 0];
function stepLegs(p, dt) {
  const leg = p.legs[p.li];
  if (!leg) { legsDone(p); return; }
  if (p.st === 'depart' && p.li === 0 && p.ls2 === 0 && !p.started) {              // wait until the jet bridge has been pulled back
    const b = G.bridges[p.stand]; if (b && b.f > 0.04) return;
    p.started = true;
  }
  if (leg.k === 'pivot') {
    if (leg.dir === undefined) leg.dir = angDiff(p.hd, leg.to) >= 0 ? 1 : -1;          // turn the short way (clockwise on a tie)
    let rem = ((leg.to - p.hd) * leg.dir) % TAU; if (rem < 0) rem += TAU;
    const step = TURN_RATE * dt * (0.35 + 0.65 * Math.min(1, rem / 0.5));
    if (rem <= step || rem > TAU - 0.05) { p.hd = leg.to; p.li++; p.ls2 = 0; } else p.hd += leg.dir * step;
    p.v = 0; return;
  }
  const path = leg.path;
  let lim = Math.max(8, pathLimit(path, p.ls2));
  if (leg.mode === 'fwd') {
    if (isBlocked(p)) lim = 0;
    if (leg.hold) {                                                          // queue for the take-off point
      const gate = Math.max(0, path.len - 330);
      if (!p.holdRes) {
        // the plane asks for the hold point shortly BEFORE the spot where it would have to stop (a stop spot behind the asking spot left a dead zone: it froze there)
        if (p.ls2 >= gate - 4) { if (!G.holdOwner || G.holdOwner === p) { G.holdOwner = p; p.holdRes = true; } }
        if (!p.holdRes) lim = Math.min(lim, Math.sqrt(2 * path.dec * Math.max(0, gate - p.ls2)));
      }
    }
  }
  p.v += clamp(lim - p.v, -path.dec * dt, path.acc * dt);
  if (p.v < 0) p.v = 0;
  p.ls2 = Math.min(path.len, p.ls2 + p.v * dt);
  const q = pathAt(path, p.ls2, _tmp); p.x = q[0]; p.y = q[1]; p.hd = leg.mode === 'rev' ? q[2] + Math.PI : q[2];
  if (p.st === 'depart' && !p.freed && (p.li > 0 || p.ls2 > 100)) { p.freed = true; G.stands[p.stand] = null; }
  if (path.len - p.ls2 < 0.01) {
    p.li++; p.ls2 = 0; p.v = 0;
    if (!p.legs[p.li]) legsDone(p);
  }
}
function legsDone(p) {
  const s = standById(p.stand);
  if (p.st === 'taxiIn') { p.st = 'parked'; p.x = s.x; p.y = s.y; p.hd = s.hd; p.v = 0; p.patience = p.pmax; p.tPark = G.t; p.legs = null; }
  else if (p.st === 'depart') { p.st = 'hold'; p.x = HOLD.x; p.y = HOLD.y; p.hd = 0; p.v = 0; p.holdT = 0; p.legs = null; G.holdOwner = p; }
}

// ---- parked planes: patience, services --------------------------------------------------------
function stepParked(p, dt) {
  if (!p.svc) {
    p.patience -= dt;
    if (p.patience <= 0) { loseGame('patience', p, 'Превышен предел ожидания по обслуживанию рейса!'); return; }
  } else updateService(p, dt);
}
function svcDuration(p, k) {
  const s = standById(p.stand); let d = SVC_TIME;
  if (k === 'deboard' || k === 'board') d = s.kind === 'jet' ? SVC_TIME : STEP_TIME_REMOTE;
  if (k === 'board' && G.upg.reg) d *= FAST;
  if (k === 'fuel' && G.upg.fuel) d *= FAST;
  if (k === 'baggage' && ((s.sector === 'A' || s.sector === 'B') ? G.upg.bagAB : (s.sector === 'C' || s.sector === 'D') ? G.upg.bagCD : false)) d *= FAST;
  return d;
}
function needsPicker(p, k) {
  const s = standById(p.stand), ab = s.sector === 'A' || s.sector === 'B';
  if (k === 'takeoff') return false;
  if (k === 'deboard') return s.kind === 'jet' ? !(ab ? G.upg.brgAB : G.upg.brgCD) : !G.upg.bus;
  if (k === 'board' && s.kind === 'jet') return !(ab ? G.upg.brgAB : G.upg.brgCD);
  if (k === 'catering') return !G.upg.cater;
  return true;
}
function startService(p, k) {
  const s = standById(p.stand), passenger = k === 'deboard' || k === 'board';
  p.svc = { k, st: 'in', t: 0, dur: svcDuration(p, k), veh: [] };
  G.sel = null; G.picker = null;
  if (passenger && s.kind === 'jet') { G.bridges[s.id].tgt = 1; G.bridges[s.id].T = p.T; SND.play('bridge'); }
  else SVC_VEH[k].forEach((vk, i) => p.svc.veh.push(spawnVehicle(p, vk, i * 0.9)));
}
function updateService(p, dt) {
  const sv = p.svc, s = standById(p.stand);
  if (sv.st === 'in') {
    const needBridge = (sv.k === 'deboard' || sv.k === 'board') && s.kind === 'jet';
    if (sv.veh.every(v => v.phase !== 'in') && (!needBridge || G.bridges[s.id].f >= 0.999)) { sv.st = 'work'; sv.t = 0; }
  } else if (sv.t += dt, sv.t >= sv.dur) {
    sv.veh.forEach(vehicleLeave);
    p.svc = null; p.svcIdx++;
    p.patience = Math.min(p.pmax, p.patience + p.pmax * 0.4);
    SND.play('done');
    if (p.svcIdx >= 5) { p.ready = true; if (G.upg.ready) SND.play('ready'); }
  }
}
function departPlane(p) {
  const s = standById(p.stand);
  p.st = 'depart'; p.legs = routeDepart(s); p.li = 0; p.ls2 = 0; p.v = 0; p.started = false; p.holdRes = false;
  if (G.bridges[s.id]) { G.bridges[s.id].tgt = 0; SND.play('bridge'); }
  G.sel = null; G.picker = null;
}
function stepHold(p, dt) {
  p.holdT += dt;
  const busy = G.planes.some(q => q.st === 'takeoff' && q.y > 430);
  if (p.holdT > 1.6 && !busy) { p.st = 'takeoff'; p.v = 0; p.lifted = false; G.holdOwner = null; takeSound(); }
}
function stepTakeoff(p, dt) {
  p.v = Math.min(590, p.v + 205 * dt); p.y -= p.v * dt; p.x = TAKEOFF.x; p.hd = 0;
  p.alt = clamp((TAKEOFF.liftY - p.y) / 380, 0, 1);
  if (!p.lifted && p.y < TAKEOFF.liftY) { p.lifted = true; tookOff(p); }
  if (p.y < TAKEOFF.y1) p.st = 'gone';
}
function tookOff(p) {
  const g = G, cycle = g.t - p.tPark;
  const speed = clamp(1.5 - (cycle - 70) / 140, 1, 1.5), lvl = 1 + 0.12 * (g.n - 1);
  const reward = Math.round(BASE_REWARD[p.T] * lvl * speed / 5) * 5;
  g.money += reward; g.earned += reward; g.score += reward * 5; g.left[p.T] = Math.max(0, g.left[p.T] - 1); g.served++;
  g.lastTake = g.t; SND.play('coin');
}

// ---- vehicles ---------------------------------------------------------------------------------
// Every vehicle drives nose first along the legs of its route (net.js, vehicleRoute); a leg with gear -1 is driven backwards.
function spawnVehicle(p, kind, delay) {
  const s = standById(p.stand), rt = vehicleRoute(s, kind, TYPES[p.T]), P = rt.inPath;
  const v = { id: G.vid++, k: kind, stand: s.id, rt, legs: [{ path: P, gear: 1 }], li: 0, s: 0, x: P.pts[0][0], y: P.pts[0][1], hd: P.tan[0], v: 0, phase: 'in', wait: delay, dead: false };
  G.vehicles.push(v); return v;
}
function vehicleLeave(v) { v.phase = 'out'; v.legs = v.rt.out; v.li = 0; v.s = 0; v.v = 0; }      // service done: back out or pull away, then drive home
function stepVehicle(v, dt) {
  if (v.wait > 0) { v.wait -= dt; return; }
  if (v.phase === 'work') return;
  const leg = v.legs[v.li], P = leg.path, L = P.len;
  v.v += clamp(pathLimit(P, v.s) - v.v, -300 * dt, 190 * dt); v.s = Math.min(L, v.s + v.v * dt);
  const q = pathAt(P, v.s, _tmp);
  v.x = q[0]; v.y = q[1]; v.hd = leg.gear < 0 ? q[2] + Math.PI : q[2];
  if (L - v.s < 0.2) {
    if (v.li + 1 < v.legs.length) { v.li++; v.s = 0; v.v = 0; v.wait = 0.2; }                    // a short stop between backing up and driving off
    else if (v.phase === 'in') { v.phase = 'work'; v.v = 0; }
    else v.dead = true;
  }
}

// ---- player commands --------------------------------------------------------------------------
function planeAt(wx, wy) {
  let best = null, bd = 1e9;
  for (const p of G.planes) {
    if (p.st !== 'parked' && p.st !== 'waiting') continue;
    const T = TYPES[p.T], r = Math.max(T.L, T.S) / 2 + 12, d = Math.hypot(wx - p.x, wy - p.y);
    let hit = d < r; if (p.st === 'parked') { const s = standById(p.stand); hit = hit || (Math.abs(wx - s.x) < s.r + 6 && Math.abs(wy - s.y) < s.r + 6); }
    if (hit && d < bd) { bd = d; best = p; }
  }
  return best;
}
function standAt(wx, wy) { return STANDS.find(s => Math.abs(wx - s.x) < s.r + 4 && Math.abs(wy - s.y) < s.r + 4) || null; }
// tap on the airfield; returns the sound to play
function tapWorld(wx, wy) {
  const g = G; if (!g || g.over) return;
  const p = planeAt(wx, wy);
  if (p && p.svc) return;                                                     // a plane that is being serviced does not react to taps (as in the original): the next service can be chosen only after this one is done; the selection of another plane stays as it is
  if (p && p !== g.sel) { g.sel = p; g.picker = null; SND.play('select'); return; }
  if (p && p === g.sel) { g.sel = null; g.picker = null; return; }
  const s = standAt(wx, wy);
  if (g.sel && g.sel.st === 'waiting' && s && !g.stands[s.id]) { sendToStand(g.sel, s); SND.play('tap'); return; }
  if (g.sel || g.picker) { g.sel = null; g.picker = null; }
}
function pressService(k) {
  const g = G; if (!g || g.over) return;
  const p = g.sel;
  if (!p || p.st !== 'parked' || p.svc) return;
  if (SERVICES[p.svcIdx] !== k) return;                                       // out of order: nothing happens
  g.glow = { i: SERVICES.indexOf(k), rel: null };                              // the pressed button glows (see drawOverlay)
  if (k === 'takeoff') { departPlane(p); SND.play('tap'); return; }
  if (g.picker && g.picker.svc === k) { g.picker = null; return; }
  if (needsPicker(p, k)) { g.picker = { plane: p, svc: k, flash: 0 }; SND.play('tap'); }
  else { startService(p, k); SND.play('tap'); }
}
function pickSize(sz) {
  const g = G; if (!g || !g.picker) return;
  const pk = g.picker, p = pk.plane;
  if (sz === p.T) { startService(p, pk.svc); SND.play('tap'); } else { pk.flash = 0.55; SND.play('error'); }
}

// ---- end of the level -------------------------------------------------------------------------
function loseGame(reason, p, text) {
  if (G.over) return;
  SND.stopLong(0.3); G.over = { win: false, reason, text, standId: p && p.stand, wx: p && p.x, wy: p && p.y }; G.overT = 0; G.sel = null; G.picker = null; SND.play('lose');
}
function winGame() {
  if (G.over) return;
  const g = G, base = g.lastArr, tut = g.n === 1, time = g.t, hold = !!g.def.hold;
  let stars;
  if (hold) {                                                  // «hold out»: the time is the same for everybody, so the stars say how many of the flights that had time to be served were taken off
    const need = g.sched.filter(e => e.t <= g.def.hold - HOLD_TURN).length, r = need ? g.served / need : 1;
    stars = r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1;
  } else stars = time <= base + (tut ? 180 : 125) ? 3 : time <= base + (tut ? 300 : 190) ? 2 : 1;
  const before = SAVE.lv[g.n] || { stars: 0, score: 0 };
  SAVE.lv[g.n] = { stars: Math.max(before.stars, stars), score: Math.max(before.score, g.score) };
  SAVE.money = g.money; writeSave();
  SND.stopLong(0.3); g.over = { win: true, stars, reward: g.earned, time, hold, served: g.served }; g.overT = 0; g.sel = null; g.picker = null; SND.play('win');
}

// ---- tutorial hints (level 1) ------------------------------------------------------------------
function updateHint() {
  const g = G; if (!g.def.tut) { g.hint = ''; return; }
  const p = g.planes[0];
  let h = 'Приготовьтесь: самолёт заходит на посадку.';
  if (p) {
    if (p.st === 'land') h = 'Самолёт заходит на посадку на правую полосу.';
    else if (p.st === 'waiting') h = g.sel === p ? 'Теперь нажмите на любую свободную стоянку.' : 'Самолёт приземлился. Нажмите на него, затем на свободную стоянку.';
    else if (p.st === 'taxiIn') h = 'Самолёт сам едет на стоянку.';
    else if (p.st === 'parked') {
      if (p.svc) h = 'Машины едут к самолёту. Подождите, пока услуга выполнится.';
      else if (p.svcIdx >= 5) h = g.sel === p ? 'Нажмите значок «Взлёт» внизу.' : 'Самолёт готов. Нажмите на него, затем на значок «Взлёт».';
      else if (g.picker) h = 'Выберите силуэт, подходящий по размеру самолёта.';
      else if (g.sel === p) h = 'Нажмите значок «' + SERVICE_NAMES[SERVICES[p.svcIdx]] + '» внизу.';
      else h = p.svcIdx === 0 ? 'Нажмите на самолёт, затем на значок «Высадка пассажиров» внизу.' : 'Следующая услуга: ' + SERVICE_NAMES[SERVICES[p.svcIdx]].toLowerCase() + '. Нажмите на самолёт.';
    } else if (p.st === 'depart' || p.st === 'hold' || p.st === 'takeoff') h = 'Самолёт сам доедет до полосы и взлетит.';
  } else if (g.left.S + g.left.M + g.left.L === 0) h = 'Отлично!';
  g.hint = h;
}
