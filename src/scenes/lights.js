// Small floating lights: the twelve that leave the lantern, one for each month of the year.
import * as THREE from 'three';
import { rng } from '../world.js';
import { MONTHS } from '../timeline.js';

// A round glow with a bright middle, shared by every light in this file
const glow = `
  float glow(vec2 p){ float d = length(p), e = max(0., 1.-d); return exp(-d*d*42.)*2.6+exp(-d*d*7.)*.34*e; }`;

const points = (attributes, material) => {
  const g = new THREE.BufferGeometry(); for (const [name, [list, size]] of Object.entries(attributes)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...material }));
  m.frustumCulled = false; return m;
};

export function createMonths() {
  const r = rng(12), P = [], K = [];
  MONTHS.forEach((start, i) => { P.push((i * 0.618 + 0.35) % 1, r(), r()); K.push(start); });
  const m = points({ position: [P, 3], aStart: [K, 1] }, {
    uniforms: { uT: { value: 0 }, uH: { value: 500 }, uFrom: { value: new THREE.Vector3() }, uWide: { value: 1 } },
    vertexShader: `attribute float aStart; uniform float uT, uH, uWide; uniform vec3 uFrom; varying float vA; varying vec3 vC;
      void main(){
        float age = max(uT-aStart, 0.), up = age*age/(age+1.6)*(.40+.07*position.y), out1 = 1.-exp(-age*.42);
        vec3 p = uFrom+vec3((position.x*2.2-.06)*uWide*out1+sin(age*1.1+position.y*20.)*.10*out1, up, (position.z-.5)*1.4*out1);
        vA = step(.001, age)*smoothstep(0.,.5,age)*(.8+.2*sin(uT*(2.+position.y*3.)+position.z*30.))*(1.+1.1*exp(-age*1.6));
        vC = mix(vec3(1.,.56,.22), vec3(1.,.80,.52), position.z);
        vec4 mv = viewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = uH*projectionMatrix[1][1]/-mv.z*(.13+.05*position.y);
      }`,
    fragmentShader: `${glow} varying float vA; varying vec3 vC; void main(){ gl_FragColor = vec4(vC*glow(gl_PointCoord*2.-1.)*vA*1.5, 1.); }`,
  });
  m.renderOrder = 6; return m;
}

// Lanterns down in the valley that people have lit: the ones a link brought along and the viewer's own.
// a and e say where a lantern is as seen from the ridge: across, and up or down.
const FAR = 140;
const spread = (tall) => (tall ? [0.38, 0.0857] : [1, 0]);    // a phone sees less of the valley, so the lanterns move closer together
export const toScreen = (a, tall) => a * spread(tall)[0] + spread(tall)[1];
export const fromScreen = (a, tall) => (a - spread(tall)[1]) / spread(tall)[0];

export function createLanterns(max) {
  const m = points({ position: [new Array(max * 3).fill(0), 3], aBorn: [new Array(max).fill(1e9), 1] }, {
    uniforms: { uNow: { value: 0 }, uH: { value: 500 }, uOn: { value: 0 }, uStay: { value: 0 }, uWalked: { value: 0 }, uSpread: { value: new THREE.Vector2(1, 0) } },
    vertexShader: `attribute float aBorn; uniform float uNow, uH, uOn, uStay, uWalked; uniform vec2 uSpread; varying float vA; varying float vPop;
      void main(){
        float age = max(uNow-aBorn, 0.), size = mix(1.15, .5, smoothstep(-.06,.15,position.y)), walk = mix(uWalked, min(age, 45.), uStay);
        vec3 d = vec3((position.x+position.z*walk*.0028*size)*uSpread.x+uSpread.y, position.y+.0012*sin(uNow*.5+position.x*40.), -1.);
        vPop = uStay*exp(-age*1.8);
        vA = uOn*mix(1., smoothstep(0.,.5,age), uStay)*(.88+.12*sin(uNow*(5.+position.y*20.)+position.x*90.));
        vec4 p = projectionMatrix*viewMatrix*vec4(cameraPosition+d*${FAR.toFixed(1)}, 1.); gl_Position = aBorn > 1e8 ? vec4(2.,2.,2.,1.) : p;
        gl_PointSize = .05*uH*projectionMatrix[1][1]*size*(1.+vPop*.7);
      }`,
    fragmentShader: `varying float vA, vPop;
      void main(){ float d = length(gl_PointCoord*2.-1.), r = d*.05, edge = smoothstep(1.,.5,d);
        gl_FragColor = vec4((vec3(6.5,3.3,1.1)*smoothstep(.0052,.0022,r)+vec3(1.,.42,.12)*(.55*exp(-r*130.)+(.10+.5*vPop)*exp(-r*34.))*edge)*vA, 1.); }`,
  });
  m.renderOrder = 3;
  const { position: P, aBorn: B } = m.geometry.attributes;
  m.show = (list) => {
    for (let i = 0; i < max; i++) { const o = list[i]; if (o) { P.setXYZ(i, o.a, o.e, i % 2 ? -1 : 1); B.setX(i, o.born); } else B.setX(i, 1e9); }
    P.needsUpdate = B.needsUpdate = true;
  };
  m.fit = (tall) => m.material.uniforms.uSpread.value.set(...spread(tall));
  return m;
}

// Soft painted fireworks. With calm on, each one is a slow glow that opens and fades in place.
const BURSTS = 5, SPARKS = 84, TAIL = 6, RISE = 0.75;
export function createFireworks(calm) {
  const r = rng(77), P = [], K = [];
  for (let b = 0; b < BURSTS; b++) for (let i = 0; i < SPARKS; i++) {
    const z = r() * 2 - 1, an = r() * Math.PI * 2, s = Math.sqrt(1 - z * z), len = 0.82 + r() * 0.24;
    const k = [r(), r()]; for (let q = 0; q < TAIL; q++) { P.push(Math.cos(an) * s * len, Math.sin(an) * s * len, b); K.push(...k, q / TAIL); }      // every spark drags a short tail
  }
  const slots = Array.from({ length: BURSTS }, () => new THREE.Vector4(0, 0, -99, 0)); let next = 0;
  const m = points({ position: [P, 3], aK: [K, 3] }, {
    uniforms: { uNow: { value: 0 }, uH: { value: 500 }, uBurst: { value: slots } },
    vertexShader: `attribute vec3 aK; uniform float uNow, uH; uniform vec4 uBurst[${BURSTS}]; varying vec3 vC;
      void main(){
        vec4 b = uBurst[int(position.z+.5)]; float age = uNow-b.z, s = age-${calm ? '0.' : RISE.toFixed(2)}, a = 0., big = 1.; vec2 p = b.xy;
        vec3 tint = b.w < .5 ? vec3(1.,.62,.24) : b.w < 1.5 ? vec3(1.,.38,.34) : b.w < 2.5 ? vec3(.50,.72,1.) : vec3(.95,.86,.70);
        ${calm ? `
        p += position.xy*.075*(.7+.3*smoothstep(0.,4.,s)); a = smoothstep(0.,1.6,s)*smoothstep(4.2,2.,s)*.5*step(aK.z,.01);` : `
        if(s < 0.){                                               // one spark climbs out of the valley
          float f = clamp(age/${RISE.toFixed(2)}-aK.x*.22, 0., 1.); p = vec2(b.x+(aK.y-.5)*.003, mix(-.02, b.y, 1.-(1.-f)*(1.-f)));
          a = step(aK.x, .3)*step(0., age)*(.9-2.4*aK.x)*step(.01, f); big = .7;
        } else {
          float q = max(0., s-aK.z*(.16+.12*s));                    // where the spark was a moment ago
          p += position.xy*(.115+.035*aK.x)*(1.-exp(-q*2.3)); p.y -= .014*q*q;
          a = exp(-s*.9)*smoothstep(3.2,1.7,s)*(1.-aK.z)*(.8+.2*sin(uNow*9.+aK.y*40.)); tint = mix(tint, vec3(1.,.9,.75), .7*exp(-s*3.)); big = 1.-.45*aK.z;
        }`}
        vC = tint*a*1.25; big *= .75+.5*aK.y;
        gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+vec3(p, -1.)*150., 1.); if(a < .004) gl_Position = vec4(2.,2.,2.,1.);
        gl_PointSize = ${calm ? '.014' : '.0125'}*uH*projectionMatrix[1][1]*big;
      }`,
    fragmentShader: `${glow} varying vec3 vC; void main(){ gl_FragColor = vec4(vC*glow(gl_PointCoord*2.-1.), 1.); }`,
  });
  m.renderOrder = 2.5;
  m.launch = (a, e, now) => { slots[next].set(a, e, now, next % 4); next = (next + 1) % BURSTS; };
  // how much the snow brightens from the bursts, 0 to 1
  m.shine = (now) => (calm ? 0 : Math.min(1, slots.reduce((sum, b) => { const s = now - b.z - RISE; return s > 0 ? sum + Math.min(1, s * 8) * Math.exp(-s * 1.7) : sum; }, 0)));
  m.rise = calm ? 0 : RISE;
  return m;
}
