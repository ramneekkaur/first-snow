// The forest: snow on the ground, painted trees, and layers of mist.
import * as THREE from 'three';
import { common } from '../shaders/common.js';
import { paintForest } from '../paint.js';
import { CLEARING, POST, RIDGE_X, TREE, groundY, pathX, ridgeY, rng } from '../world.js';
import { APART, STEP } from '../timeline.js';

// trail: "path" follows the path through the forest, "ridge" is a line that leads to where the walker stands
function ground(U, w, d, nx, nz, cx, cz, height, trail) {
  const geo = new THREE.PlaneGeometry(w, d, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `${common}
      varying vec3 vP, vN; uniform float uWalk, uFigure, uHem; uniform vec4 uFeet[2], uStop, uTrail; uniform vec2 uVeer;
      const float DEEP = .055;                                    // depth of a footprint in metres
      float pathX(float z){ return sin(z*.085)*1.5+sin(z*.031+1.)*1.1+uVeer.y*smoothstep(uVeer.x+3.6, uVeer.x+.5, z); }
      float line(float z){ return ${trail === 'path' ? 'pathX(z)' : '.22*sin(z*.6)*smoothstep(.4, 2.4, z)'}; }
      // one boot in the snow. q: across and along, the toes point to minus y. x: how deep, y: snow pushed up around it
      vec2 boot(vec2 q, float side){
        q = mat2(.994,-.11*side,.11*side,.994)*q; if(abs(q.x) > .17 || abs(q.y-.04) > .32) return vec2(0.);
        float crumb = noise(vP.xz*38.)-.5, a = length((q-vec2(0.,-.05))/vec2(.058,.108)), b = length((q-vec2(0.,.082))/vec2(.046,.066));
        float h = clamp(.5+.5*(b-a)/.45, 0., 1.), d = mix(b, a, h)-.45*h*(1.-h)+crumb*.10;
        float drag = .30*smoothstep(1., .2, length((q-vec2(.004*side,.20))/vec2(.034,.13))+crumb*.5);      // the heel brushes the snow on its way in
        float rim = smoothstep(1.0, 1.18, d)*smoothstep(1.75, 1.2, d)*(.35+.9*noise(vP.xz*23.+7.));
        return vec2(max(smoothstep(1.12, .80, d), drag), rim);
      }
      vec2 prints(vec2 p){
        const float s = ${STEP.toFixed(3)}; vec2 o = vec2(0.);
        ${trail === 'path' ? 'vec2 q = p; float from = uWalk+s*.5;' : 'vec2 r = p-uTrail.xy; vec2 q = vec2(dot(r, vec2(uTrail.w,-uTrail.z)), dot(r, uTrail.zw)); float from = s*.5;'}
        if(abs(q.x-line(q.y)) < .5) for(float i=-1.;i<=1.;i++){
          float k = floor(q.y/s)+i, c = (k+.5)*s; if(c < from) continue;
          float side = mod(k, 2.) < .5 ? 1. : -1.; vec2 dir = normalize(vec2((line(c+.1)-line(c-.1))*5., 1.)), f = q-vec2(line(c)+side*${APART.toFixed(3)}, c);      // each one points along the trail
          o = max(o, boot(vec2(dot(f, vec2(dir.y,-dir.x)), dot(f, dir)), side));
        }
        for(int i=0;i<2;i++) if(uFeet[i].z < .02) o = max(o, boot(p-uFeet[i].xy, uFeet[i].w));                  // the boots the walker stands in
        if(uStop.w > .5) o = max(o, boot(p-uStop.xy, uStop.z));
        return o;
      }
      float dug(vec2 p){ vec2 h = prints(p); return h.x-h.y*.32*(1.-h.x); }
      // what the lantern can't reach because the walker is in the way: the legs close by, the coat further off
      float figure(vec2 p){
        float high = uL.y-vP.y, sh = 0.; vec2 v = p-uL.xz; float R = length(v); v /= R;
        for(int i=0;i<3;i++){
          vec2 f = i < 2 ? uFeet[i].xy : (uFeet[0].xy+uFeet[1].xy)*.5; float r = dot(f-uL.xz, v); if(r < .02 || r > R) continue;
          float hit = high*(1.-r/R), past = R-r, wide = i < 2 ? .05 : .19, soft = .02+past*.11, on = i < 2 ? smoothstep(uHem+.05, uHem-.05, hit)*smoothstep(uFeet[i].z-.02, uFeet[i].z+.04, hit) : smoothstep(uHem-.05, uHem+.05, hit);
          sh = max(sh, on*smoothstep(wide+soft, wide-soft, abs((f.x-uL.x)*v.y-(f.y-uL.z)*v.x))*exp(-past*.42));
        }
        return 1.-sh*uFigure;
      }
      void main(){
        float e = .06; vec2 q = vP.xz;
        float n0 = fbm(q*1.7)+.25*noise(q*9.);
        vec3 n = normalize(vN + vec3(n0-fbm((q+vec2(e,0.))*1.7)-.25*noise((q+vec2(e,0.))*9.), 0., n0-fbm((q+vec2(0.,e))*1.7)-.25*noise((q+vec2(0.,e))*9.))*1.6);
        float deep = 0., dark = 0., pr = dug(q);
        if(pr != 0.){                                             // the walls of a print catch the light on one side and hide it on the other
          const float s = .012; n = normalize(n+vec3(dug(q+vec2(s,0.))-pr, 0., dug(q+vec2(0.,s))-pr)*DEEP/s);
          deep = max(pr, 0.); vec3 l = normalize(uL-vP); vec2 to = normalize(l.xz)*min(.11, DEEP*deep*length(l.xz)/max(l.y, .05));
          dark = clamp(deep-max(dug(q+to), 0.), 0., 1.);
        }
        float sh = shadowAt(vP)*(uFigure > 0. ? figure(q) : 1.)*(1.-.75*dark);
        vec3 c = vec3(.8,.86,.95)*uAmb*(.55+.45*n.y)*(.75+.5*fbm(q*.5));
        c += vec3(.9,.86,.84)*lightAt(vP, n, .28)*sh;
        vec3 h3 = fract(floor(q*70.).xyx*vec3(.1031,.1030,.0973)); h3 += dot(h3, h3.yzx+33.33); float g = fract((h3.x+h3.y)*h3.z); vec3 v = normalize(vP-cameraPosition);
        c += lightAt(vP, vec3(0.,1.,0.), .4)*sh*step(.9955, g)*uPoint*smoothstep(9., 3.5, distance(vP, cameraPosition))*(.5+.5*sin(g*900.+v.x*60.+v.z*40.))*5.;
        c *= mix(vec3(1.), vec3(.40,.43,.52), deep);
        for(int i=0;i<2;i++){ float up = uFeet[i].z; vec2 f = (q-uFeet[i].xy)/(vec2(.085,.17)*(1.+up*4.)); c *= 1.-(.55-.35*smoothstep(0., .14, up))*exp(-dot(f, f)*1.1); }      // it is always a little darker right under a boot
        gl_FragColor = vec4(mist(c, vP), 1.);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 0;
  return mesh;
}

const treeVertex = `
  attribute vec4 aAt; attribute vec4 aKind; varying vec2 vUv; varying vec3 vP; varying float vTone, vHigh; uniform float uTime, uFar;
  void main(){
    vec3 base = aAt.xyz; float h = aAt.w; vec3 p = vec3(position.x*h*aKind.y*aKind.z, position.y*h, 0.);
    float sway = position.y*position.y*h*.0035; p.x += sin(uTime*.7+base.x*.7+base.z)*sway;
    vec3 f = cameraPosition-base; f.y = 0.; f = normalize(f); vec3 r = normalize(vec3(f.z, 0., -f.x));
    vP = base+r*p.x+vec3(0.,p.y,0.); vTone = aKind.w; vHigh = p.y;
    vUv = vec2((uv.x*.98+.01+aKind.x)*.25, uv.y);
    float d = distance(cameraPosition, base);
    gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
    if(d > uFar) gl_Position = vec4(2.,2.,2.,1.);
  }`;
// dark and light: the colours of needles or bark
export const treeShade = (dark = 'vec3(.05,.10,.10)', light = 'vec3(.16,.27,.22)') => `
  vec3 shade(vec4 t, vec3 wp, float tone){
    vec3 cam = normalize(vec3(cameraPosition.x-wp.x, 0., cameraPosition.z-wp.z)), right = vec3(cam.z, 0., -cam.x);
    vec3 n = normalize(right*(t.b-.5)*2.2+vec3(0.,.35+.5*t.r,0.)+cam*.75);
    vec3 needles = mix(${dark}, ${light}, t.g), snow = vec3(.80,.86,.95);
    vec3 alb = mix(needles, snow, smoothstep(.15,.8,t.r))*tone;
    vec3 c = alb*uAmb*(.45+.9*t.g);
    c += alb*lightAt(wp, n, .3)*(.35+t.g)*1.25;
    c += snow*uLc*(1.-uPoint)*.05*t.r;
    return c;
  }`;

function trees(U, tex, list) {
  list.sort((a, b) => a.z - b.z);                                  // far trees first
  const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, 0.5, 0);
  const geo = new THREE.InstancedBufferGeometry(); geo.index = plane.index; geo.attributes.position = plane.attributes.position; geo.attributes.uv = plane.attributes.uv;
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((t) => [t.x, t.y, t.z, t.h])), 4));
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((t) => [t.kind, t.kind === 3 ? 0.16 : 0.46, t.flip, t.tone])), 4));
  geo.instanceCount = list.length;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...U, tTree: { value: tex }, uFar: { value: 62 } }, transparent: true, side: THREE.DoubleSide,
    vertexShader: treeVertex,
    fragmentShader: `${common} varying vec2 vUv; varying vec3 vP; varying float vTone, vHigh; uniform sampler2D tTree; ${treeShade()}
      void main(){ vec4 t = texture2D(tTree, vUv); float l = fract(vUv.x*4.), n = noise(vec2(vP.x+vP.z, vP.y)*vec2(7., 16.));
        t.a -= smoothstep(.09, .015, min(l, 1.-l))*(.25+1.3*n);                                   // branches that reach the edge of the picture end unevenly
        float round = vUv.x > .75 ? min(1., pow((l-.5)*9.5, 2.)) : 0.;                            // a bare trunk is round, and every tree stands in a little drift of snow
        if(t.a < .3 || vHigh < .17+.13*round+.08*noise(vec2((vP.x+vP.z)*5., 3.))) discard;
        gl_FragColor = vec4(mist(shade(t, vP, vTone), vP), smoothstep(.3,.75,t.a)); }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 2;
  return mesh;
}

function mistCards(U, spots) {
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1);
  spots.forEach(([x, y, z, w, h, a], i) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...U, uA: { value: a }, uS: { value: i * 7.3 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${common} varying vec2 vUv; varying vec3 vP; uniform float uA, uS;
        void main(){ vec2 q = vUv*vec2(3.,1.4)+uS; float n = fbm(q+vec2(uTime*.02,0.)+fbm(q*1.6-uTime*.015));
          float e = smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x)*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.35,vUv.y);
          float near = smoothstep(2.,7.,distance(vP, cameraPosition));
          vec3 c = mistColour(normalize(vP-cameraPosition))*1.12+lightAt(vP, vec3(0.,1.,0.), 1.)*.12;
          gl_FragColor = vec4(c, e*smoothstep(.28,.75,n)*uA*near); }`,
    }));
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.renderOrder = 3; group.add(m);
  });
  return group;
}

export function createForest(U) {
  const tex = paintForest(), r = rng(9), list = [], group = new THREE.Group();
  for (let tries = 0; tries < 9000 && list.length < 640; tries++) {
    const z = 16 - r() * 118, x = pathX(z) + (r() * 2 - 1) * (8 + r() * 34), off = Math.abs(x - pathX(z));
    if (off < 2.3 + r() * 1.1) continue;
    if (Math.hypot(x - CLEARING.x, (z - CLEARING.z) * 0.8) < 5.2 || (z > CLEARING.z && z < CLEARING.z + 9 && off < 3.4)) continue;
    if (z > 1 && z < 14 && Math.abs(x - pathX(8) + 1.0) < 2.2) continue;
    if (list.some((t) => Math.hypot(t.x - x, t.z - z) < (off < 6 ? 1.5 : 1.15))) continue;
    const bare = r() < (off < 7 ? 0.42 : 0.2), young = !bare && r() < 0.34;
    list.push({ x, z, y: groundY(x, z) - 0.15, kind: bare ? 3 : young ? 2 : (r() * 3) | 0, h: bare ? 13 + r() * 5 : young ? 3 + r() * 3 : 9 + r() * 8, flip: r() < 0.5 ? -1 : 1, tone: 0.75 + r() * 0.5 });
  }
  // keep the view of the post open
  for (let i = list.length; i--;) { const t = list[i]; if (t.z > POST.z - 2.5 && t.z < POST.z + 6.5 && Math.abs(t.x - pathX(t.z)) < 3) list.splice(i, 1); }
  group.add(ground(U, 110, 130, 170, 260, 0, -45, groundY, 'path'), trees(U, tex, list));
  group.add(mistCards(U, [[-6, 1.7, -14, 26, 5, 0.5], [7, 2.2, -24, 30, 7, 0.6], [-4, 2.6, -36, 40, 9, 0.6], [4, 2, -48, 30, 7, 0.5], [-7, 2.2, -70, 34, 8, 0.65], [6, 3, -78, 44, 11, 0.6]]));

  // the last place: a snowy ridge with pines on both sides
  const last = new THREE.Group(), s = rng(4), edge = [];
  [[-9.6, -1.5, 11], [-10.9, 0.5, 14], [-12.6, -3.4, 12], [-14.4, -1, 15], [-15.5, -5, 12], [-9.2, -5.4, 5.5], [-17, -3, 14], [6.2, -1.2, 8], [7.8, 0.8, 14], [8.8, -4, 11], [11, -2, 15], [12.8, -5, 12], [7, -5.6, 5.5], [-7.4, -4.6, 2.9], [5.1, -4.6, 2.8]]
    .forEach(([x, z, h]) => edge.push({ x: RIDGE_X + x, z, y: ridgeY(x, z) - 0.2, h, kind: (s() * 3) | 0, flip: s() < 0.5 ? -1 : 1, tone: 0.85 + s() * 0.3 }));
  last.add(ground(U, 70, 44, 120, 90, RIDGE_X, -6, (x, z) => ridgeY(x - RIDGE_X, z), 'ridge'), trees(U, tex, edge));
  // pines on the far side of the wishing tree
  const beyond = [[7.4, -1.6, 9], [8.8, 0.4, 13], [10.2, -4, 11], [5.6, -5.2, 3.2], [11.6, -1, 14], [-8.4, -5.4, 4.2]].map(([dx, z, h]) => ({ x: TREE.x + dx, z, y: ridgeY(TREE.x - RIDGE_X + dx, z) - 0.2, h, kind: (s() * 3) | 0, flip: s() < 0.5 ? -1 : 1, tone: 0.85 + s() * 0.3 }));
  last.add(trees(U, tex, beyond));

  return { group, last, trunks: list, edge, beyond };
}
