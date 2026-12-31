import './way.js';
import * as THREE from 'three';
import './style.css';
import { createPost, LEVELS } from './post.js';
import { createForest } from './scenes/forest.js';
import { createSky, SUN_ANGLE } from './scenes/sunrise.js';
import { createSnow } from './scenes/snowflakes.js';
import { createFireworks, createLanterns, createMonths } from './scenes/lights.js';
import { createWalker, FIG, handAt, HOOK } from './scenes/lantern.js';
import { createWishTree } from './scenes/tree.js';
import { createTree } from './tree.js';
import { CLEARING, POST, RIDGE_X, TREE, groundY, pathX, ridgeY } from './world.js';
import { APART, dawnAt, END, fadeAt, feetAt, flameAt, gustAt, liftAt, lightsAt, MORNING, movingAt, NIGHT, passAt, ramp, shotAt, STEP, treeCamera } from './timeline.js';
import { CONTROLS, CREDIT, FRIENDS, LETTER, lines as film, PROGRESS, SEND, START, TITLE, TOLD, VALLEY, WALK } from './text.js';
import { createSound } from './audio/sound.js';
import { account } from './account.js';
import { connected } from './base.js';
import { createFriends } from './friends.js';
import { KEEP, personal } from './personal.js';
import { createShare } from './share.js';
import { createWalkers, walkerNow } from './walkers.js';
import { createTable } from './cut.js';
import { createLetter, daysTo, isOpen, nextEve } from './letter.js';
import { createProgress, did as counted } from './progress.js';
import { ALL, createValley } from './valley.js';
import { createPanel, createTrail } from './journey.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(pointer: coarse)').matches;
const params = new URLSearchParams(location.search);
// the seconds of the film that the places after it are made from
const TABLE = 21.8;                                                   // the clearing, before the lights rise
const HANDS = 35, DARK = 36, LIT = 38.6;                              // the lantern post: the walker arrives, holds their lantern up to the dark one, and lowers it again once both burn
const JUMP = 10;                                                      // the two buttons beside Pause go this many seconds back and forward
const QUIET = 3;                                                      // after this many seconds without a touch, the buttons on the film fade away
const NAMED = 6.2;                                                    // how long the name stands alone after the film
const still = params.has('t') ? parseFloat(params.get('t')) : null;   // ?t=26 freezes the film at 26 seconds, ?end starts at the end

// ---- words ----
$('title').textContent = TITLE; $('by').textContent = CREDIT.line; $('name').textContent = CREDIT.name;
const own = personal.letter, opened = !!own && isOpen(own);             // a letter the viewer once wrote to themselves, and whether its day has come
$('for').textContent = personal.to ? START.forName(personal.to) : '';
$('gift').textContent = own ? (opened ? LETTER.gift(own.since) : LETTER.closed(own.on, daysTo(own.on))) : personal.cut ? START.gift(personal.from) : '';
addEventListener('hashchange', () => location.reload());              // another personal link was opened in this tab
for (const { label, url } of [...CREDIT.links, connected && { label: CREDIT.privacy, url: './privacy.html' }].filter(Boolean)) {
  if (!url) continue;
  const a = document.createElement('a'); a.href = url; a.textContent = label; a.target = '_blank'; a.rel = 'noopener'; $('links').append(a);
}
const write = (l) => {
  const p = document.createElement('p'); p.className = l.big ? 'line big' : 'line'; if (l.name) p.classList.add('named');
  if (l.big) { const b = document.createElement('b'), s = document.createElement('span'); b.textContent = l.big; s.textContent = l.small; p.append(b);
    if (l.name) { const n = document.createElement('b'); n.className = l.name.length > 11 ? 'who long' : 'who'; n.dir = 'auto'; n.textContent = l.name; p.append(n); } p.append(s); } else { p.textContent = l.text; p.dir = 'auto'; }
  $('words').append(p); return { ...l, p, was: -1 };
};
const story = film({ ...personal, letter: opened }).map(write);
let told = [];                                                        // what the sunrise at the end of the walk says
function words(lines, t) {
  let any = 0;
  for (const l of lines) {
    const o = ramp(t, l.from, l.from + 1.3) * (1 - ramp(t, l.to - 1.1, l.to)); any = Math.max(any, o);
    if (o !== l.was) { l.was = o; l.p.style.opacity = o; l.p.style.filter = o < 1 && o > 0 ? `blur(${((1 - o) * 7).toFixed(2)}px)` : 'none'; l.p.style.visibility = o ? 'visible' : 'hidden'; }
  }
  return any;
}

// ---- picture ----
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('film'), antialias: false, powerPreference: 'high-performance' }); } catch { document.body.classList.add('nogl'); }
if (renderer) start();

function start() {
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(0x000000, 1);
  const c3 = (r, g, b) => new THREE.Vector3(r, g, b);
  const U = {
    uTime: { value: 0 }, uL: { value: c3(0, 0, 0) }, uLc: { value: c3(0, 0, 0) }, uPoint: { value: 1 }, uAmb: { value: c3(0, 0, 0) },
    uFog1: { value: c3(0, 0, 0) }, uFog2: { value: c3(0, 0, 0) }, uFogD: { value: 0.04 }, uWalk: { value: 0 },
    // the walker's feet and prints: feet and stop are places in the snow, trail is the line that leads to the walker on the ridge, veer turns the path towards them in the clearing. hem: how high the coat ends, for the shadow
    uFeet: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uStop: { value: new THREE.Vector4() }, uTrail: { value: new THREE.Vector4() }, uVeer: { value: new THREE.Vector2(0, 0) }, uFigure: { value: 0 }, uHem: { value: 0 },
    uTr: { value: Array.from({ length: 10 }, () => c3(0, 0, 0)) },
  };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 160), post = createPost(renderer);
  scene.matrixWorldAutoUpdate = true;
  const forest = createForest(U), sky = createSky(U), snow = createSnow(U, phone ? 2600 : 4200), walker = createWalker(U, personal.scarf), months = createMonths();
  const lanterns = createLanterns(KEEP + ALL), fireworks = createFireworks(calm), wishTree = createWishTree(U, calm);
  scene.add(sky, forest.group, forest.last, walker.body, walker.lamp, walker.halo, walker.core, walker.post, walker.halo2, walker.core2, months, lanterns, fireworks, wishTree.group, snow);
  walker.wear(walkerNow()); walker.post.place(POST.x, groundY(POST.x, POST.z), POST.z);
  const hook = [POST.x + HOOK.x, groundY(POST.x, POST.z) + HOOK.y - 0.17, POST.z + 0.05];

  let level = phone ? 1 : 0, tall = false, low = false, crowd = 0, tree = null;
  // Every shot is composed for a wide picture. On a less wide screen the camera sees just as much from left to right, and more above and below
  const WIDE = 2.2, fit = (fov) => { const a = camera.aspect; return tall || a > WIDE ? fov : 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * WIDE / a) * (180 / Math.PI); };
  function resize() {
    const box = $('frame').getBoundingClientRect(), w = Math.max(2, box.width), h = Math.max(2, box.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(LEVELS[level].pixels / (w * h)));
    renderer.setPixelRatio(1); renderer.setSize(Math.round(w * k), Math.round(h * k), false);
    post.resize(Math.round(w * k), Math.round(h * k), LEVELS[level].brush);
    camera.aspect = w / h; tall = w / h < 0.95; low = !tall && h <= 460; crowd = tall ? Math.max(0, 460 / h - 0.545) : 0;
    snow.material.uniforms.uH.value = h * k;
    wishTree.u.uH.value = h * k;
    for (const m of [months, lanterns, fireworks]) m.material.uniforms.uH.value = h * k;
    lanterns.fit(tall); tree?.fit(tall);
  }
  new ResizeObserver(() => { resize(); if (!playing) draw(clock); }).observe($('frame'));

  const lerp3 = (v, a, b, k) => v.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  const pos = c3(0, 0, 0), look = c3(0, 0, 0), sun = c3(0, 0, 0);

  function draw(t) {
    const now = t + idle, staying = YOURS.includes(at), b = staying ? now : t;      // b: small movements, such as breathing and flames, that go on while the film stands still
    const shot = shotAt(t), name = shot.name, morning = name === 'sunrise', resting = name === 'clearing', atPost = name === 'post', dawn = dawnAt(t), lift = atPost ? liftAt(t) : 0, pass = atPost ? passAt(t) : 0, hand = handAt(lift), gust = gustAt(t), flame = flameAt(t);
    U.uTime.value = now;

    // camera, with a breath of handheld movement
    const atTree = at === 'valley', cam = atTree ? treeCamera(since, tall) : shot.camera(t, tall), sway = calm ? 0 : 0.012;
    pos.fromArray(cam.pos); look.fromArray(cam.look);
    pos.x += (Math.sin(b * 0.9) + Math.sin(b * 1.7 + 1) * 0.5) * sway; pos.y += (Math.sin(b * 1.13 + 2) + Math.sin(b * 2.1) * 0.4) * sway;
    camera.position.copy(pos); camera.up.set(Math.sin(b * 0.6) * sway * 0.4, 1, 0); camera.lookAt(look);
    const room = ROOM[at === 'turn' ? 'sunrise' : at]?.[tall ? 1 : low ? 2 : 0] ?? [0, 1, 0];
    camera.fov = fit(cam.fov * (room[1] ?? 1)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // after the film the whole picture moves up a little, so the words and buttons have the snow at the bottom for themselves
    const raise = (room[0] + (room[2] ?? 1) * crowd) * (at === 'turn' ? ramp(t - END, NAMED, NAMED + 2) : 1); if (raise) { camera.projectionMatrix.elements[9] = -raise; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }

    // the walker
    const wz = atTree ? TREE.z + 0.7 : shot.walkerZ(t), moving = movingAt(t), phase = (-wz / STEP) * Math.PI;
    const wx = atTree ? TREE.x - (tall ? 2.0 : 2.75) : morning ? RIDGE_X : resting ? CLEARING.x - 1.12 : pathX(wz), wy = morning ? ridgeY(wx - RIDGE_X, wz) : groundY(wx, wz);
    const swing = moving * Math.sin(phase * 0.5 + 0.6) * 0.13 + Math.sin(b * 1.3) * 0.03 - gust * (0.22 + Math.sin(t * 7) * 0.08), carry = !resting;
    // a point next to the walker (x from the line they walk on, y above the snow, z towards the camera), as it falls on their flat canvas. Also how much larger it looks there.
    const line = (z) => (morning || resting ? wx : pathX(z)), snowY = (x, z) => (morning ? ridgeY(x - RIDGE_X, z) : groundY(x, z));
    const see = (x, y, z) => { const px = line(wz + z) + x, py = snowY(line(wz + z), wz + z) + y, k = (pos.z - wz) / (pos.z - wz - z); return [pos.x + (px - pos.x) * k - wx, pos.y + (py - pos.y) * k - wy + 0.03, k]; };
    const feet = feetAt(t, atTree); walker.draw(phase, b, moving, carry, morning ? dawn : 0, swing, gust, flame, lift, feet, see);
    feet.forEach((o, i) => U.uFeet.value[i].set(line(wz + o.z) + o.side * APART, wz + o.z, o.down ? 0 : Math.max(0.021, o.up), o.side));
    const stop = shot.stop && t >= shot.goes ? -shot.stop * STEP : 0, stopSide = Math.floor(shot.stop) % 2 ? -1 : 1; U.uStop.value.set(pathX(stop) + stopSide * APART, stop, stopSide, stop ? 1 : 0);
    U.uVeer.value.set(wz, resting ? wx - pathX(wz) : 0); U.uTrail.value.set(wx, wz, ...(atTree ? [-0.985, 0.17] : [0.2, 0.98])); U.uFigure.value = morning ? 0 : 0.6;
    walker.body.position.set(wx + 0.1, wy + FIG.h / 2 - FIG.foot - 0.03, wz);
    walker.body.material.uniforms.uLift.value = 1 - dawn;

    // the light
    const flick = (1 + Math.sin(b * 11) * 0.03 + Math.sin(b * 17.3 + 1) * 0.03 + Math.sin(b * 5.1) * 0.04) * flame;
    const lamp = carry ? [wx + hand.x - Math.sin(-swing) * 0.17, wy + hand.y - 0.2, wz - 0.12] : [CLEARING.x - 0.62, groundY(CLEARING.x - 0.62, CLEARING.z + 0.75) + 0.2, CLEARING.z + 0.75];
    walker.lamp.visible = !carry;
    walker.lamp.position.set(lamp[0], lamp[1] - 0.02, lamp[2] - 0.02);
    const sunE = -0.045 + 0.26 * ramp(t, MORNING + 1.5, MORNING + 16);
    if (morning) {
      sun.set(pos.x + SUN_ANGLE * 400, pos.y + Math.max(0.02, sunE) * 400, pos.z - 400);
      U.uL.value.copy(sun); U.uPoint.value = 0; const k = ramp(t, MORNING + 3.5, MORNING + 12) * 0.95; U.uLc.value.set(1.75 * k, 0.8 * k, 0.36 * k);
      lerp3(U.uAmb.value, [0.036, 0.06, 0.13], [0.085, 0.095, 0.19], dawn); lerp3(U.uFog1.value, [0.035, 0.06, 0.12], [0.24, 0.16, 0.2], dawn); lerp3(U.uFog2.value, [0.02, 0.035, 0.08], [0.12, 0.12, 0.22], dawn); U.uFogD.value = 0.012;
      const warm = atTree ? 1 - ramp(t, NIGHT, MORNING + 3.4) : 0;    // until the sun comes, the lights of the tree warm the snow around it
      if (warm > 0) { const k = 1.05 * warm * (0.94 + 0.06 * Math.sin(t * 1.3 + idle * 1.1)); U.uL.value.set(TREE.x - 0.5, TREE.y + 2.3, TREE.z + 1.7); U.uPoint.value = 1; U.uLc.value.set(k, 0.5 * k, 0.18 * k); }
    } else {
      U.uL.value.fromArray(lamp); U.uPoint.value = 1; const k = (resting ? 2.9 : name === 'forest' ? 5 : 3.0) * flick * (1 + 0.45 * pass);
      // at the post: two flames together, then the one that stays behind
      if (pass) lerp3(U.uL.value, lamp, hook, pass * (0.5 + 0.5 * ramp(t, 38.7, 40.8)));
      U.uLc.value.set(1.0 * k, 0.47 * k, 0.15 * k);
      U.uAmb.value.set(0.050, 0.086, 0.150); U.uFog1.value.set(0.050, 0.088, 0.142); U.uFog2.value.set(0.012, 0.024, 0.050); U.uFogD.value = resting ? 0.036 : 0.042;
    }
    for (const g of [walker.halo, walker.core]) { g.visible = !morning; g.position.fromArray(lamp); }
    walker.halo.material.uniforms.uA.value = name === 'forest' ? 0.16 : 0.07; walker.core.material.uniforms.uA.value = name === 'forest' ? 0.7 : 0.16;
    walker.post.visible = walker.halo2.visible = walker.core2.visible = atPost;
    if (atPost) { walker.drawPost(pass, lift, b); for (const g of [walker.halo2, walker.core2]) g.position.fromArray(hook); walker.halo2.material.uniforms.uA.value = 0.07 * pass; walker.core2.material.uniforms.uA.value = 0.16 * pass; }
    months.visible = resting; months.material.uniforms.uT.value = t; months.material.uniforms.uFrom.value.set(lamp[0], lamp[1] + 0.05, lamp[2]); months.material.uniforms.uWide.value = tall ? 0.5 : 1;
    U.uWalk.value = morning ? 1e4 : wz;

    // which trunks cast shadows
    const near = (atTree ? [{ x: wx, z: wz, h: 0 }, { x: TREE.x, z: TREE.z, h: 3.4 }, ...forest.beyond] : morning ? [{ x: RIDGE_X, z: -2.4, h: 0 }, ...forest.edge] : (
      forest.trunks.map((o) => [Math.hypot(o.x - lamp[0], o.z - lamp[2]), o]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((o) => o[1])));
    for (let i = 0; i < 10; i++) { const o = near[i]; if (o) U.uTr.value[i].set(o.x, o.z, morning ? (o.h ? o.h * 0.07 : 0.17) : o.h ? o.h * 0.014 : 0.16); else U.uTr.value[i].z = 0; }

    forest.group.visible = !morning; forest.last.visible = morning;
    const s = snow.material.uniforms; s.uFall.value = (t + idle) * (calm ? 0.35 : 0.85) * (morning ? 0.55 : 1); s.uWind.value = name === 'forest' ? 1.6 : resting ? 0.45 : 1;
    s.uPush.value = (calm ? 1 : 3.4) * ramp(t, 11.2, 14);
    s.uAmount.value = name === 'forest' ? 1 : name === 'walk' || atPost ? 0.75 : resting ? 0.45 : 0.42 - 0.26 * dawn; s.uCrystal.value = resting ? 1 : 0; if (at === 'snowflake') s.uAmount.value = 0.8;
    sky.material.uniforms.uValley.value = morning ? 1 : 0; sky.material.uniforms.uDawn.value = dawn; sky.material.uniforms.uSunE.value = sunE; sky.material.uniforms.uLights.value = lightsAt(t); sky.material.uniforms.uWalked.value = t - MORNING - 4;
    sky.material.uniforms.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);

    // lanterns people have lit, and fireworks
    const lu = lanterns.material.uniforms;
    lanterns.visible = morning; lu.uNow.value = now; lu.uStay.value = staying ? 1 : 0; lu.uWalked.value = t - MORNING - 4; lu.uOn.value = staying ? 1 - 0.6 * dawn : lightsAt(t);
    wishTree.group.visible = atTree; wishTree.u.uOn.value = (1 - 0.55 * dawn); wishTree.u.uHush.value += ((tree?.singing ? 1 : 0) - wishTree.u.uHush.value) * 0.06;
    fireworks.visible = morning && staying; fireworks.material.uniforms.uNow.value = now;
    if (atTree) sky.material.uniforms.uLights.value = 0;
    if (staying) { const f = fireworks.shine(now); U.uAmb.value.x += f * 0.05; U.uAmb.value.y += f * 0.03; U.uAmb.value.z += f * 0.02; }

    const lk = post.look; lk.uTime.value = t; lk.uFade.value = fadeAt(t) * dip; lk.uGlow.value = morning ? 0.13 : 0.34;
    lk.uRays.value = morning ? ramp(t, MORNING + 5, MORNING + 12) : 0;
    if (morning) { sun.project(camera); lk.uSun.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5); }
    // the name: alone after the film, then small at the top, and again at the end of the walk
    const late = t - END, gone = next ? 1 - ramp(away, 0, 0.5) : 1, big = (at === 'end' ? ramp(late, 0, 2.2) * (1 - ramp(late, NAMED - 0.8, NAMED)) : at === 'sunrise' ? ramp(since, ending - 0.6, ending + 1.4) : 0) * gone;
    const credit = at === 'turn' ? ramp(late, NAMED, NAMED + 1) * gone : big; $('credit').style.opacity = credit; $('credit').style.visibility = credit ? 'visible' : 'hidden';
    const any = Math.max(words(story, at === 'film' ? t : -1), words(told, at === 'sunrise' ? since : -1));
    lk.uDim.value = 1 - 0.42 * any; lk.uTall.value = tall ? 1 : 0; lk.uVeil.value = 1 - (tall ? 0.72 : 0.55) * big;
    renderer.setRenderTarget(post.main); renderer.render(scene, camera); post.render();
  }

  // ---- playing ----
  // at: where the visitor is. "start", "film" while it plays, "end" while the name stands alone, "turn" when it is their turn to walk, then the places after the film: "snowflake", "valley", "send", "sunrise"
  // next: the place they are walking to, while the picture is dark. since: seconds since they arrived. away: seconds since they left. dusk: where the sun was, when the sky has to go back to night on the way
  // how far the picture moves up on a wide screen, on a tall one, and on a phone on its side. 1 is half its height. On short phones it moves up more (crowd). The second number makes everything look smaller, the third says how much of crowd counts
  const ROOM = { snowflake: [[0.17], [0, 1, 0.7], [0.28]], valley: [[0.1], [0.1], [0.19]], send: [[0.24], [0.24], [0.4, 1.28]], sunrise: [[0.17], [0.02, 1, 0.6], [0.29]] };
  const YOURS = ['snowflake', 'valley', 'send', 'sunrise'];
  let blink = null;                                   // while the picture is dark for a moment in the same place
  let at = 'start', next = null, since = 9, away = 0, dusk = 0, dip = 1, ending = 0;
  let dragging = false, moved = false, later = 0, hiding = 0;            // dragging: the line is held. moved: the film is at another second than its music. later, hiding: timers
  let clock = 0, idle = 0, playing = false, paused = false, last = 0, slow = 0, count = 0, tried = 0, settled = false, ready = false, frame = 0;
  const did = { flakes: 0, fireworks: 0, wish: false, sent: false, to: '', cut: null, letter: false };      // what the visitor has made on this walk
  const sound = createSound();
  const panel = createPanel(), trail = createTrail(go), walkOn = panel.button(WALK.on, () => go(trail.after(stop()))), again = panel.button(WALK.again, play), toHome = () => { home(); panel.focus(); }, toStart = panel.button(CONTROLS.home, toHome);
  const valley = createValley({
    lanterns, fireworks, sound, before: personal.lit.map((o) => ({ ...o, born: 0 })),
    onLit(what) { trail.done('valley'); counted.add(what === 'firework' ? 'fireworks' : 'lanterns'); if (what === 'firework') did.fireworks++; else if (valley.mine.length === 1 && !tree.open) panel.say(VALLEY.mine); },
  });
  // where something is as seen from the ridge: across, and up or down
  const seen = (x, y, z) => { const d = pos.z - z; return [(x - pos.x) / d, (y - pos.y) / d]; };
  const walkerSeen = () => { const p = walker.body.position, [a, top] = seen(p.x, p.y + 0.95, p.z); return { a, top }; };
  tree = createTree({
    scene: wishTree, sound, panel, walkOn, ask: !personal.people ? VALLEY.tap : own?.since ? VALLEY.own(own.since, personal.lit.length) : VALLEY.before(personal.people), onHung(text, isNew) { counted.set('wish', text); did.wish = !!text; if (isNew) trail.done('valley'); }, time: () => clock + idle, lantern: () => { const p = walker.body.position; return [p.x + 0.3, p.y - 0.2, p.z]; },
    travel(then) { blink = { gone: 0, then }; document.body.classList.add('moving'); sound.steps(0.2); },
    celebrate: () => { const now = clock + idle; valley.firework(tall ? 0.05 : -0.13, tall ? 0.27 : 0.30, now); },
  });

  // ---- walking from place to place ----
  const stop = () => (at === 'end' || at === 'turn' ? 'film' : at);         // the lantern on the trail that belongs to this moment
  function set(place) { at = document.body.dataset.at = place; trail.at(stop()); walkOn.textContent = place !== 'start' && trail.after(stop()) === 'film' ? WALK.film : WALK.on; }
  // Snow and mist keep moving forwards while the clock jumps
  const jump = (t) => { idle += clock - t; clock = t; };
  function go(place) {
    if (!ready || next || place === at) return; if (place === 'film') return play();
    if (at === 'valley') tree.leave();
    blink = null; next = place; away = 0; dusk = place !== 'sunrise' && ['end', 'turn', 'sunrise'].includes(at) ? clock : 0; document.body.classList.add('moving');
    sound.open(); sound.steps(dusk ? 1.6 : 0.2); if (!playing) { playing = true; roll(); }
  }
  function arrive() {
    if (at === 'snowflake') table.hide(); const place = next; next = null; since = 0; dip = 0; document.body.classList.remove('moving'); set(place); places[place](); if (place !== 'snowflake') panel.focus();
  }
  const places = {
    snowflake() { jump(TABLE); table.show(); },
    valley() { trail.count('valley'); jump(NIGHT); valley.start(clock + idle); tree.arrive(tall); },
    send() { jump(did.sent ? LIT : HANDS); atPost(); },
    sunrise() {
      jump(NIGHT); sound.dawn(); told.forEach((l) => l.p.remove()); const sum = TOLD.did({ ...did, lanterns: valley.mine.length }), from = sum ? 10 : 5.2;
      told = [{ from: 1, to: 4.8, text: TOLD.yours }, ...(sum ? [{ from: 5.2, to: 9.8, text: sum }] : []), { from, to: from + 5.2, big: TOLD.big(personal.to), name: personal.to, small: TOLD.small }].map(write); ending = from + 5.4;
      panel.say(''); panel.buttons();
    },
  };
  function atPost(how) {
    const more = panel.button(did.sent ? SEND.open : SEND.light, () => share.open(did.cut, did.cut && personal.cut ? personal.from : ''));
    panel.say(how ? SEND[how](did.to) : did.sent ? SEND.shared(did.to) : did.cut ? SEND.flake : SEND.ask); if (did.sent) panel.buttons(walkOn, more); else panel.buttons(more, walkOn);
  }

  // after the film: their turn to walk. If their letter is open, they read it first
  let readIt = false;
  const reader = panel.button(LETTER.read, () => {
    if (at !== 'start') sound.open();
    letter.read(at === 'sunrise' ? letter.latest() : own, () => { readIt = true; if (at === 'turn') { turn(); panel.focus(); } });
  });
  function turn() {
    if (opened && !readIt) { panel.say(LETTER.ready(own.since)); panel.buttons(reader, walkOn, again); return; }
    panel.say(personal.cut ? WALK.gift(personal.from) : WALK.turn); panel.buttons(walkOn, again, toStart);
  }
  // the end of the walk: a letter for the next New Year's Eve
  const writer = panel.button(LETTER.write, () => letter.write());
  function nextYear() {
    const last = letter.latest();
    if (last && !isOpen(last)) { panel.say(last.kept ? LETTER.waits(last.on) : LETTER.loose(last.on), [last.kept ? LETTER.again : LETTER.get, letter.keep]); panel.buttons(again); return; }
    if (last && !readIt) panel.say(LETTER.ready(last.since), [LETTER.read, reader.onclick]); else panel.say(LETTER.ask(nextEve()));
    panel.buttons(writer, again);
  }

  function advance(dt) {
    since += dt; const was = clock;
    if (next) {
      away += dt; if (dusk) clock = dusk + (NIGHT - dusk) * ramp(away, 0, 2.4);
      dip = Math.min(dip, 1 - (dusk ? ramp(away, 1.7, 2.4) : ramp(away, 0, 0.6))); idle += dt - (clock - was);
      if (away > (dusk ? 3 : 1.5)) arrive(); return;
    }
    if (!blink) dip = Math.max(dip, ramp(since, 0, 1.3));
    if (dragging) { idle += dt; return; }                             // the snow falls on while the line is held
    if (at === 'film') {
      // sound starts a moment late after a pause, so the picture gently slows down or hurries until both are together again
      const music = clock < END ? sound.at() : null, late = music === null ? 0 : music - clock;
      clock += dt * (1 + Math.max(-0.5, Math.min(0.5, late * 2))); if (clock > END) finish(); return;
    }
    if (at === 'end' || at === 'turn') { clock += dt; if (at === 'end' && clock > END + NAMED) { set('turn'); turn(); panel.focus(); } return; }
    if (at === 'send') clock = Math.max(clock, Math.min(did.sent ? LIT : DARK, clock + dt));
    if (at === 'sunrise') {
      clock += dt; const show = did.fireworks && [0.4, 1.5, 2.7].findIndex((s) => since - dt < ending - 5.4 + s && since >= ending - 5.4 + s);
      if (did.fireworks && show >= 0) valley.firework((tall ? [0.05, -0.12, 0.14] : [-0.13, 0.02, 0.2])[show], [0.3, 0.26, 0.32][show], clock + idle);
      if (since - dt < ending && since >= ending) { trail.done('sunrise'); sound.leave(); nextYear(); panel.focus(); }
    }
    idle += dt - (clock - was); if (at === 'valley') { valley.tick(clock + idle, tree.singing); tree.tick(clock + idle); }
    if (blink) { blink.gone += dt; dip = Math.min(dip, 1 - ramp(blink.gone, 0, 0.45)); if (blink.gone > 0.55) { const { then } = blink; blink = null; since = 0; dip = 0; document.body.classList.remove('moving'); then(); } }
  }
  const share = createShare({
    getLanterns: () => valley.mine, onLeave() { did.cut = null; atPost(); },
    onSent(how, to) { trail.count('sent'); counted.add('sent'); if (did.cut) table.sent(); did.sent = true; did.to = to; trail.done('send'); sound.note(0.55, 1); sound.note(0.8, 1, 1.5, 0.2); atPost(how); panel.focus(); },
  });
  const letter = createLetter({
    sound, calm, look: () => ({ walk: walkerNow(), scarf: personal.scarf }), getLanterns: () => valley.mine,
    onChange(written) { if (written) { did.letter = true; trail.count('letter'); } if (at === 'sunrise' && !next) { nextYear(); panel.focus(); } },
  });
  const table = createTable({
    sound, calm, gift: personal.cut, by: personal.from, wear: snow.wear, panel, walkOn, send: () => go('send'), progress: () => progress.open(), home: toHome,
    onSolved(before) { trail.done('snowflake'); if (!before) { did.flakes++; trail.count('snowflake'); friends?.quiet(); } }, onMade(cut) { trail.done('snowflake'); did.cut = cut; did.sent = false; },
  });
  const friends = account && createFriends({
    scores: () => table.saved().scores, onNews(me) { table.take(me.days); if ('wish' in me) counted.set('wish', me.wish ?? ''); },
    onLeft(forget) { if (forget) table.forget(); counted.set('wish', ''); location.reload(); }, onChange: front, open: () => progress.open(true),
  });
  const progress = createProgress({ saved: table.saved, letter: letter.latest, friends, toToday() { if (at === 'snowflake') table.today(); else go('snowflake'); } });
  const mine = panel.button(PROGRESS.open, () => progress.open()), signIn = panel.button(FRIENDS.signIn, () => progress.open(true)), sayYes = panel.button(FRIENDS.yes, () => progress.open(true));
  const waiting = () => ready && !calm && still === null && !document.hidden && at === 'start' && !next;
  const roll = () => { cancelAnimationFrame(frame); last = performance.now(); slow = count = 0; frame = requestAnimationFrame(tick); };
  function tick(now) {
    if (!playing && !waiting()) return;
    const dt = Math.min(0.25, Math.max(0, now - last) / 1000); last = now; if (playing) advance(dt); else idle += dt;
    slow += dt; if (++count === 40) {                              // step quality down if frames are slow
      const each = slow / count; slow = count = 0;
      // battery saving holds every page at 30 frames a second. A smaller picture doesn't help there, so take the better one back
      if (tried && each < 0.036 && each > tried * 0.95) { level--; settled = true; tried = 0; resize(); }
      else if (!settled && each > 0.03 && level < LEVELS.length - 1) { tried = each; level++; resize(); } else tried = 0;
    }
    draw(clock); showTime(); frame = requestAnimationFrame(tick);
  }
  function play() {
    if (!ready) return;
    if (at === 'snowflake') table.hide(); if (at === 'valley') tree.leave();
    document.body.classList.remove('moving'); trail.count('start'); clock = params.has('end') ? END + 0.1 : 0; next = blink = null; dip = 1; since = 9; set('film'); moved = false; sound.play(clock);
    playing = true; roll(); stir();
  }
  const finish = () => { set('end'); trail.done('film'); trail.count('film'); };
  // the first screen
  const begin = panel.button(START.begin, play), walkers = personal.sent ? null : createWalkers((look) => { walker.wear(look); if (!playing) draw(clock); }), who = walkers && panel.button(START.walker, () => walkers.open());
  // back to it, from the film and from every place
  function home() {
    if (at === 'snowflake') table.hide(); if (at === 'valley') tree.leave(); blink = null; document.body.classList.remove('moving');
    clearTimeout(later); moved = dragging = paused = playing = false; document.body.classList.remove('paused'); sound.quiet(); sound.hush();
    next = null; dip = 1; since = 9; jump(0); set('start'); front(); draw(0); if (waiting()) roll();
  }
  // the words and buttons of the first screen. Whoever comes with a friend link is asked first. Signing in is offered until somebody has joined, but not on a film for somebody
  function front() {
    if (at !== 'start' || next) return; if (personal.friend && friends) $('gift').textContent = friends.note;
    panel.say(START.hint); if (friends?.asked) panel.buttons(sayYes, begin); else panel.buttons(begin, who || (opened && reader), progress.any() && mine, friends && !friends.joined && !personal.sent && !personal.cut && signIn);
  }
  const spot = new THREE.Vector3();
  $('film').addEventListener('pointerdown', (e) => {
    if (at !== 'valley' || next) return;
    const b = $('film').getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    if (tree.tap(x, y, camera, b.width, b.height)) return;
    spot.set(x, y, 0.5).unproject(camera).sub(camera.position);
    if (spot.z < 0) valley.tap(spot.x / -spot.z, spot.y / -spot.z, clock + idle, tall, walkerSeen());
  });
  $('mute').onclick = () => { const off = sound.toggle(); $('mute').textContent = off ? CONTROLS.off : CONTROLS.on; $('mute').setAttribute('aria-pressed', String(!off)); };
  $('mute').textContent = CONTROLS.on;

  // ---- the buttons on the film ----
  const watching = () => still === null && (at === 'film' || at === 'end'), name = (id, text) => { $(id).title = text; $(id).setAttribute('aria-label', text); };
  // after a jump the music has to start again from there. Otherwise it goes on where it stopped
  const music = () => { if (moved) { moved = false; sound.play(clock); } else sound.resume(); };
  function hold(on) { paused = on; playing = !on; document.body.classList.toggle('paused', on); name('pause', on ? CONTROLS.play : CONTROLS.pause); if (on) sound.pause(); else { music(); roll(); } stir(); }
  // goes to any second of the film. While somebody taps quickly or holds the line, only the picture follows, and the music waits until they are done
  function seekTo(t) {
    const to = Math.min(END, Math.max(0, t)), last = to === END && !dragging; if (at === 'end' && last) return;
    if (at === 'end') set('film'); jump(to); moved = true; sound.quiet(); clearTimeout(later); stir();
    if (last) { finish(); if (paused) hold(false); }                  // the name needs a moment to appear, so the film goes on
    if (paused) { draw(clock); showTime(); } else if (!dragging) later = setTimeout(() => { if (watching() && moved && !paused && !document.hidden) music(); }, 160);
  }
  const by = (s) => seekTo(Math.min(clock, END) + s);
  const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let shown = -1;
  function showTime() {
    if (!watching()) return; const t = Math.min(clock, END); if (Math.abs(t - shown) < 0.1 && t < END) return; shown = t;
    if (!dragging) $('seek').value = t; $('seek').style.setProperty('--p', `${(t / END) * 100}%`); $('now').textContent = clockText(t); $('seek').setAttribute('aria-valuetext', CONTROLS.at(Math.floor(t), Math.floor(END)));
  }
  // everything on the film fades away until somebody moves, taps or presses a key
  function stir() {
    document.body.classList.remove('quiet'); clearTimeout(hiding);
    hiding = setTimeout(() => { if (paused || dragging || (matchMedia('(hover: hover)').matches && document.querySelector('#player:hover, #controls:hover, #home:hover'))) stir(); else document.body.classList.add('quiet'); }, QUIET * 1000);
  }
  name('pause', CONTROLS.pause); name('rewind', CONTROLS.back(JUMP)); name('forward', CONTROLS.forward(JUMP)); $('seek').setAttribute('aria-label', CONTROLS.seek); $('home').textContent = CONTROLS.home;
  for (const n of document.querySelectorAll('#player text')) n.textContent = JUMP;
  $('seek').max = END; $('whole').textContent = clockText(END); $('player').hidden = $('home').hidden = still !== null;
  for (const [id, what] of [['pause', () => hold(!paused)], ['rewind', () => by(-JUMP)], ['forward', () => by(JUMP)]]) $(id).onclick = (e) => { if (e.detail) e.currentTarget.blur(); if (watching()) what(); };      // after a click the space bar should pause, not press that button again
  $('home').onclick = toHome;
  $('seek').oninput = () => { if (!watching()) return; dragging = true; seekTo(+$('seek').value); };
  const drop = () => { if (dragging) { dragging = false; seekTo(+$('seek').value); } }; for (const what of ['change', 'pointerup', 'touchend']) $('seek').addEventListener(what, drop);
  addEventListener('keydown', (e) => {
    if (!watching()) return; stir(); if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); by(e.code === 'ArrowLeft' ? -JUMP : JUMP); }
    else if (e.code === 'Space' && !e.target.closest?.('button, a, textarea')) { e.preventDefault(); hold(!paused); }
  });
  addEventListener('pointermove', (e) => { if (watching() && e.pointerType === 'mouse' && (e.movementX || e.movementY)) stir(); });
  // on a phone a tap on the picture brings the buttons, and another one hides them
  addEventListener('pointerdown', (e) => { if (!watching()) return; if (e.pointerType !== 'mouse' && !paused && !document.body.classList.contains('quiet') && !e.target.closest('button, input, a, #player')) { clearTimeout(hiding); document.body.classList.add('quiet'); } else stir(); });
  document.addEventListener('visibilitychange', () => {
    if (still !== null) return;
    if (own && !opened && isOpen(own) && at === 'start') return location.reload();      // its day has come while the page was open
    if (at === 'start' && !next) { if (waiting()) roll(); return; }
    if (document.hidden) { playing = false; sound.pause(); } else if (!playing && !paused) { playing = true; music(); roll(); }
  });

  renderer.compile(scene, camera); resize(); draw(still ?? 6);                                      // compiles everything before the film begins
  const seek = (t) => { set(t > END ? 'end' : 'film'); clock = t; draw(t); };
  ready = true; if (still !== null) { seek(still); window.film = { seek }; return; }
  home();
  if (trail.fresh) trail.count('new'); trail.count('visit'); if (!own && (personal.sent || personal.cut || personal.people || personal.friend)) trail.count('link');
  friends?.wants?.then(front); if (account?.back) friends.returned(); else friends?.quiet();
}
