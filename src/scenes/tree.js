// The wishing tree: an old bare tree on the ridge, with one small paper light for every wish. It grows until it is full.
// Then the older wishes hang on trees further away, and every light on those is a wish too.
import * as THREE from 'three';
import { common } from '../shaders/common.js';
import { paintWishTree } from '../paint.js';
import { RIDGE_X, ridgeY, TREE } from '../world.js';
import { treeCamera } from '../timeline.js';
import { FULL } from '../wishes.js';
import { treeShade } from './forest.js';

export const TINT = { red: [1, 0.30, 0.22], gold: [1, 0.62, 0.20], green: [0.50, 0.86, 0.40], blue: [0.42, 0.64, 1], white: [1, 0.88, 0.72],
  pink: [1, 0.42, 0.62], peach: [1, 0.52, 0.36], mint: [0.36, 0.95, 0.68], sky: [0.34, 0.80, 1], lilac: [0.70, 0.46, 1] };
const GUESTS = 2;                                     // room for the visitor's own wish and for one they came to read, on every tree
const FLY = 2.4, TRAIL = 14;                          // seconds a new light needs to reach its branch
const grown = (n) => 0.7 + 0.3 * Math.min(1, n / FULL);      // how large a tree with n wishes is
// Where the trees in the distance stand, seen from the camera: across, how large they look, and how far up the hills. The nearest one comes first
const FAR = {
  wide: [[-0.365, 0.150, 0], [0.460, 0.140, 0], [-0.250, 0.098, 0], [0.560, 0.090, 0.004], [-0.080, 0.080, 0], [0.372, 0.070, 0.004], [-0.305, 0.066, 0.092], [0.515, 0.058, 0.100], [-0.415, 0.054, 0.128], [-0.225, 0.050, 0.104], [0.430, 0.046, 0.116], [-0.350, 0.040, 0.158]],
  tall: [[0.160, 0.092, 0], [-0.072, 0.066, 0], [-0.188, 0.060, 0], [0.092, 0.050, 0.004], [-0.110, 0.034, 0.050]],
};

export function createWishTree(U, calm) {
  const { texture, spots } = paintWishTree(), max = Math.min(spots.length, FULL + GUESTS), group = new THREE.Group(), front = new THREE.Group(), flip = { value: 0 };
  front.position.set(TREE.x, TREE.y, TREE.z); group.add(front);
  const wood = new THREE.Mesh(new THREE.PlaneGeometry(TREE.h, TREE.h), new THREE.ShaderMaterial({
    uniforms: { ...U, tTree: { value: texture }, uFlip: flip }, transparent: true,
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${common} varying vec2 vUv; varying vec3 vP; uniform sampler2D tTree; uniform float uFlip; ${treeShade('vec3(.05,.042,.045)', 'vec3(.24,.185,.155)')}
      void main(){ vec4 t = texture2D(tTree, vUv); if(t.a < .2) discard; t.b = mix(t.b, 1.-t.b, uFlip); gl_FragColor = vec4(mist(shade(t, vP, 1.05), vP), smoothstep(.2,.65,t.a)); }`,
  }));
  wood.position.set(0, TREE.h / 2, 0); wood.renderOrder = 4; front.add(wood);

  // places on the branches, from the foot of the tree
  const at = spots.map(([u, v], i) => new THREE.Vector3(u * TREE.h, v * TREE.h - 0.1, 0.06 + (i % 5) * 0.02));
  const fill = (g, count) => (name, size, value = 0) => { const a = new THREE.Float32BufferAttribute(new Array(count * size).fill(value), size); g.setAttribute(name, a); return a; };
  const g = new THREE.BufferGeometry(), set = fill(g, max);
  g.setAttribute('position', new THREE.Float32BufferAttribute(at.slice(0, max).flatMap((p) => p.toArray()), 3));
  const tint = set('aTint', 3), hit = set('aHit', 1, -99), glow = set('aGlow', 1), born = set('aBorn', 1, 1e9);
  const u = { uNow: { value: 0 }, uH: { value: 500 }, uOn: { value: 1 }, uHush: { value: 0 }, uAside: { value: 0 } };
  const lights = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aTint; attribute float aHit, aGlow, aBorn; uniform float uNow, uH, uOn, uHush; varying vec3 vT; varying float vA, vPulse, vTurn;
      void main(){
        float w = sin(uNow*.9+position.x*2.7+position.y)*.6+sin(uNow*1.7+position.x*5.)*.4; vec3 p = position+vec3(w*.022, 0., 0.);
        float since = max(uNow-aHit, 0.); vPulse = smoothstep(0.,${calm ? '.6' : '.08'},since)*exp(-since*${calm ? '.5' : '.75'}); vT = aTint; vTurn = w*.10;
        vA = smoothstep(0.,.7,uNow-aBorn)*uOn*(.86+.14*sin(uNow*(1.6+fract(position.x*7.)*2.)+position.y*30.))*(.62+.5*aGlow)*mix(1., .38+vPulse, uHush);
        vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = aBorn > 1e8 ? vec4(2.,2.,2.,1.) : projectionMatrix*mv;
        gl_PointSize = .40*uH*projectionMatrix[1][1]/-mv.z*(1.+.12*aGlow+.45*vPulse);
      }`,
    fragmentShader: `varying vec3 vT; varying float vA, vPulse, vTurn;
      void main(){
        vec2 q = gl_PointCoord*2.-1.; q.y = -q.y; q = mat2(cos(vTurn), sin(vTurn), -sin(vTurn), cos(vTurn))*q; float d = length(q);
        vec2 b = abs(q)-vec2(.115+.02*q.y, .155); float box = length(max(b, 0.))+min(max(b.x, b.y), 0.)-.05, body = smoothstep(.03, -.02, box);
        float core = exp(-dot(q*vec2(1.5,1.), q*vec2(1.5,1.))*38.), halo = exp(-d*d*8.)*max(0., 1.-d);
        gl_FragColor = vec4((vT*vT*body*(1.05+.9*vPulse)+mix(vT, vec3(1.,.85,.6), .45)*core*.95+vT*halo*(.34+1.3*vPulse))*vA, 1.);
      }`,
  }));
  lights.frustumCulled = false; lights.renderOrder = 6; front.add(lights);

  // the light that leaves the lantern and finds its branch
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(new Array(TRAIL * 3).fill(0), 3)); f.setAttribute('aLag', new THREE.Float32BufferAttribute(Array.from({ length: TRAIL }, (_, i) => i / TRAIL), 1));
  const fu = { uF: { value: -1 }, uH: u.uH, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3() } };
  const spark = new THREE.Points(f, new THREE.ShaderMaterial({
    uniforms: fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aLag; uniform float uF, uH; uniform vec3 uFrom, uTo; varying float vA;
      void main(){ float t = clamp(uF-aLag*.16, 0., 1.), e = t*t*(3.-2.*t); vec3 p = mix(uFrom, uTo, e); p.y += sin(e*3.1416)*.9; p.x += sin(e*6.2832)*.35; p.z += sin(e*3.1416)*.8;
        vA = (1.-aLag)*step(.001, t)*smoothstep(1.16, 1., uF); vec4 mv = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = .24*uH*projectionMatrix[1][1]/-mv.z*(1.-.6*aLag); }`,
    fragmentShader: `uniform vec3 uTint; varying float vA; void main(){ float d = length(gl_PointCoord*2.-1.); gl_FragColor = vec4((mix(uTint, vec3(1.,.9,.7), .5)*exp(-d*d*30.)*2.2+uTint*exp(-d*d*6.)*.35*max(0.,1.-d))*vA, 1.); }`,
  }));
  spark.frustumCulled = false; spark.renderOrder = 9; spark.visible = false; group.add(spark);

  // ---- the trees in the distance: one drawing of the same tree with many copies, and all their lights as one set of points ----
  const most = Math.max(FAR.wide.length, FAR.tall.length), copy = new THREE.PlaneGeometry(1, 1); copy.translate(0, 0.5, 0);
  const each = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size); copy.setAttribute(name, a); return a; }, foot = each('aFoot', 3), shape = each('aShape', 3);
  const woods = new THREE.InstancedMesh(copy, new THREE.ShaderMaterial({
    uniforms: { ...U, tTree: { value: texture }, uNow: u.uNow, uAside: u.uAside }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aFoot, aShape; uniform float uNow; varying vec2 vUv; varying vec3 vP; varying float vIn, vFlip; void main(){ vUv = uv; vFlip = step(aShape.y, 0.); vIn = smoothstep(0., 1.6, uNow-aShape.z); vP = aFoot+vec3(position.x*aShape.x*aShape.y, position.y*aShape.x, 0.); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${common} varying vec2 vUv; varying vec3 vP; varying float vIn, vFlip; uniform sampler2D tTree; uniform float uAside; ${treeShade('vec3(.05,.042,.045)', 'vec3(.24,.185,.155)')}
      void main(){ vec4 t = texture2D(tTree, vUv); if(t.a < .1) discard; t.b = mix(t.b, 1.-t.b, vFlip); gl_FragColor = vec4(mix(mist(shade(t, vP, .9), vP), mistColour(normalize(vP-cameraPosition)), .12), smoothstep(.1,.5,t.a)*vIn*(1.-.45*uAside)); }`,
  }), most);
  for (let i = 0; i < most; i++) woods.setMatrixAt(i, new THREE.Matrix4());
  woods.count = 0; woods.frustumCulled = false; woods.renderOrder = 1; group.add(woods);
  const dots = new THREE.BufferGeometry(), put = fill(dots, most * FULL), dotAt = put('position', 3), dotTint = put('aTint', 3), dotBorn = put('aBorn', 1, 1e9), dotSize = put('aSize', 1);
  const sparks = new THREE.Points(dots, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aTint; attribute float aBorn, aSize; uniform float uNow, uH, uOn, uHush, uAside; varying vec3 vT; varying float vA;
      void main(){ vT = aTint; vA = smoothstep(0.,1.2,uNow-aBorn)*uOn*(.78+.22*sin(uNow*(1.2+fract(position.x*7.)*1.6)+position.y*40.))*mix(1., .5, uHush)*mix(1., .4, uAside);
        vec4 mv = viewMatrix*vec4(position, 1.); gl_Position = aBorn > 1e8 ? vec4(2.,2.,2.,1.) : projectionMatrix*mv; gl_PointSize = max(2.5, aSize*uH*projectionMatrix[1][1]/-mv.z); }`,
    fragmentShader: `varying vec3 vT; varying float vA; void main(){ float d = length(gl_PointCoord*2.-1.); gl_FragColor = vec4((mix(vT*vT, vec3(1.,.80,.50), .30)*exp(-d*d*11.)*1.25+vT*exp(-d*d*2.5)*max(0.,1.-d)*.16)*vA, 1.); }`,
  }));
  sparks.frustumCulled = false; sparks.renderOrder = 5; group.add(sparks);
  // the highest line of the ridge in a direction. The trees stand behind it, so nobody sees where they touch the ground
  const eye = (tall) => treeCamera(1e3, tall).pos;
  function skyline(a, tall) { const [x, y, z] = eye(tall); let m = -9; for (let d = 2; d < 22; d += 0.4) m = Math.max(m, (ridgeY(x + a * d - RIDGE_X, z - d) - y) / d); return m; }
  const places = Object.fromEntries(Object.entries(FAR).map(([k, list]) => { const tall = k === 'tall', [x, y, z] = eye(tall); return [k, list.map(([a, size, up], i) => { const d = 15 + (0.17 - size) * 130; return { x: x + a * d, y: y + (skyline(a, tall) - (up ? 0 : size * 0.055) + up) * d, z: z - d, h: size * d, side: i % 2 ? 1 : -1 }; })]; }));

  let shown = [], flying = null, far = [], size = grown(0), aim = size, side = 1, tall = false, lastFar = '', aside = 0, was = 0; const v = new THREE.Vector3();
  const spotOn = (i) => front.localToWorld(v.copy(at[i])), stand = () => { front.scale.set(size * side, size, size); flip.value = side < 0 ? 1 : 0; front.updateWorldMatrix(true, false); };
  stand();
  return {
    group, lights, max, u,
    // list: the wishes to hang, in the order they take their places. Those already hanging keep their time of arrival.
    show(list, now, slow = true) {
      const seen = new Map(shown.map((w, i) => [w.id, born.getX(i)]));
      shown = list.slice(0, max);
      for (let i = 0; i < max; i++) {
        const w = shown[i]; if (!w) { born.setX(i, 1e9); continue; }
        tint.setXYZ(i, ...(TINT[w.colour] ?? TINT.gold)); glow.setX(i, Math.min(1, Math.log2(1 + w.lights) / 5)); hit.setX(i, -99);
        born.setX(i, seen.get(w.id) ?? now + (slow ? 0.6 + (i % 40) * 0.07 : 0));
      }
      tint.needsUpdate = glow.needsUpdate = hit.needsUpdate = born.needsUpdate = true;
    },
    get shown() { return shown; },
    // n: how many wishes this tree has. number: which tree it is, every second one is turned around. slow: it grows while people watch
    grow(n, number, slow) { aim = grown(n); side = number % 2 ? -1 : 1; if (!slow || calm) size = aim; stand(); },
    // the trees in the distance, the nearest one first: [{ tree, colours }], one colour for every wish
    behind(list, now, isTall) {
      tall = isTall; far = list.slice(0, FAR[tall ? 'tall' : 'wide'].length); const key = JSON.stringify([far, tall]); if (key === lastFar) return; lastFar = key;
      woods.count = far.length; dotBorn.array.fill(1e9);
      far.forEach((t, k) => {
        const o = places[tall ? 'tall' : 'wide'][k], h = o.h * grown(t.colours.length), from = now + 0.5 + k * 0.22; Object.assign(t, { x: o.x, y: o.y, z: o.z, h });
        foot.setXYZ(k, o.x, o.y, o.z); shape.setXYZ(k, h, o.side, now - 1);
        t.colours.forEach((c, i) => { const n = k * FULL + i, [a, b] = spots[i]; dotAt.setXYZ(n, o.x + a * h * o.side, o.y + b * h, o.z + 0.05); dotTint.setXYZ(n, ...(TINT[c] ?? TINT.gold)); dotBorn.setX(n, from + (i % 18) * 0.05); dotSize.setX(n, h * 0.078); });
      });
      for (const a of [foot, shape, dotAt, dotTint, dotBorn, dotSize]) a.needsUpdate = true;
    },
    // when each light comes on, and where it hangs: how far to the right and how high, 0 to 1
    arrivals: (now) => shown.map((_, i) => ({ wait: born.getX(i) - now, x: spots[i][0] * side + 0.5, y: spots[i][1] })).filter((o) => o.wait > 0),
    ring(id, now) { const i = shown.findIndex((w) => w.id === id); if (i >= 0) { hit.setX(i, now); hit.needsUpdate = true; } },
    // the new wish flies from the lantern to its branch, then done() runs
    fly(id, from, now, done) {
      const i = shown.findIndex((w) => w.id === id); if (i < 0) return done();
      if (calm) { born.setX(i, now); born.needsUpdate = true; return done(); }
      born.setX(i, 1e9); born.needsUpdate = true; fu.uFrom.value.fromArray(from); fu.uTint.value.fromArray(TINT[shown[i].colour] ?? TINT.gold); flying = { i, start: now, done, landed: false };
    },
    // reading: while somebody reads a wish, the trees in the distance step back a little
    tick(now, reading) {
      const dt = Math.min(0.1, Math.max(0, now - was)); was = now; u.uNow.value = now; aside += ((reading ? 1 : 0) - aside) * Math.min(1, dt * 4); u.uAside.value = aside;
      if (size !== aim) { size = Math.abs(aim - size) < 0.0005 ? aim : size + (aim - size) * Math.min(1, dt * 1.2); stand(); }
      spark.visible = !!flying; if (!flying) return;
      const k = (now - flying.start) / FLY; fu.uF.value = k; fu.uTo.value.copy(spotOn(flying.i));
      if (k >= 1 && !flying.landed) { flying.landed = true; born.setX(flying.i, now - 0.5); born.needsUpdate = true; flying.done(); }
      if (k > 1.2) flying = null;
    },
    // which wish is under a tap? x and y from -1 to 1, reach in pixels, w and h the size of the picture
    find(x, y, camera, w, h, reach) {
      let best = null, near = reach;
      shown.forEach((wish, i) => { spotOn(i).project(camera); const d = Math.hypot((v.x - x) * w / 2, (v.y - y) * h / 2); if (d < near) { near = d; best = wish; } });
      return best;
    },
    // and which tree in the distance? A small tree is easy to miss, so a tap may land a little beside it
    findTree(x, y, camera, w, h) {
      let best = null, near = 1.15;
      for (const t of far) {
        v.set(t.x, t.y + t.h * 0.55, t.z).project(camera); const cx = v.x, cy = v.y; v.set(t.x, t.y + t.h, t.z).project(camera); const half = Math.max(22, ((v.y - cy) * h) / 2 / 0.45 * 0.5);
        const d = Math.hypot(((cx - x) * w) / 2, ((cy - y) * h) / 2) / half; if (d < near) { near = d; best = t.tree; }
      }
      return best;
    },
  };
}
