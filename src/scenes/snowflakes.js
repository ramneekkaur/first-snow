// Falling snow around the camera, plus a few large flakes close to the lens.
import * as THREE from 'three';
import { common } from '../shaders/common.js';
import { rng } from '../world.js';

export function createSnow(U, count) {
  const r = rng(2), P = [], K = [];
  for (let i = 0; i < count; i++) { P.push(r(), r(), r()); K.push(r(), r(), r()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uH: { value: 500 }, uAmount: { value: 1 }, uWind: { value: 1 }, uFall: { value: 0 }, uPush: { value: 0 }, uCrystal: { value: 0 }, uOwn: { value: 0 }, uPaper: { value: null } },
    transparent: true, depthWrite: false,
    vertexShader: `${common}
      attribute vec3 aK; uniform float uH, uAmount, uWind, uFall, uPush, uOwn; varying vec3 vC; varying float vA, vS, vR, vN, vO;
      void main(){
        vec3 box = vec3(15., 9., 20.);
        vec3 p = position*box; p.y -= uFall*(.75+.6*aK.x); p.x -= uFall*(.42*uWind)*(.7+.6*aK.y)+uPush*(.7+.6*aK.x);
        p.x += sin(uTime*(.5+aK.y)+aK.z*20.)*.16; p.z += cos(uTime*(.4+aK.x)+aK.y*20.)*.14;
        vec3 centre = cameraPosition+vec3(0.,.3,-9.4);
        p = mod(p-centre+box*.5, box)-box*.5+centre;
        vec4 mv = viewMatrix*vec4(p,1.); float d = -mv.z; gl_Position = projectionMatrix*mv;
        float s = (.011+.017*aK.z*aK.z)*uH*projectionMatrix[1][1]/max(d,.05);
        float blur = smoothstep(2.6,.5,d);                         // close flakes are out of focus
        vO = uOwn*step(.955, fract(aK.x*7.3+aK.z*3.1));             // the few that take the shape of a snowflake somebody has cut
        s *= mix(1.+blur*2.2, 5.5, vO); vS = s; vN = blur*(1.-vO);
        gl_PointSize = clamp(s, 1.2, uH*mix(.075, .17, vO));
        vec3 L = uL-p; float ld = length(L);
        vec3 lit = uLc*mix(.055+.2*pow(max(dot(normalize(p-cameraPosition), normalize(L)),0.),10.), .5/(1.+.9*ld*ld), uPoint);
        vC = uAmb*1.25+uFog1*.7+lit; vR = aK.x*6.28+uTime*(aK.y-.5);
        vA = max(step(aK.y, uAmount), vO)*mix(.85,.2,vN)*smoothstep(.25,.7,d)*exp(-d*uFogD*1.1)*min(1., s/1.6)*(1.-smoothstep(16.,19.,d));
        if(vA < .004) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vA, vS, vR, vN, vO; uniform float uCrystal; uniform sampler2D uPaper;
      void main(){
        vec2 p = gl_PointCoord*2.-1.; float d = length(p); if(d > 1.) discard;
        if(vO > .5){ float c = cos(vR), s = sin(vR); float a = texture2D(uPaper, mat2(c,-s,s,c)*p*.5+.5).a; gl_FragColor = vec4(vC*1.5+vec3(.05,.06,.09), vA*a); return; }
        float soft = mix(smoothstep(1.,.15,d), smoothstep(1.,.82,d)*(.72+.4*smoothstep(.4,.95,d)), vN);
        if(uCrystal > .5 && vS > 13. && vN < .35){                 // real six-sided crystals when we are close enough to see them
          float a = atan(p.y,p.x)+vR; a = abs(mod(a+.5236,1.0472)-.5236); vec2 q = vec2(cos(a),sin(a))*d;
          float c = smoothstep(.07,.02,q.y)*step(q.x,.95);
          for(int i=1;i<4;i++){ float x = .24*float(i); vec2 b = q-vec2(x,0.); float l = .34-.07*float(i);
            float t = clamp(dot(b,vec2(.5,.866)),0.,l); c = max(c, smoothstep(.06,.015,length(b-vec2(.5,.866)*t))); }
          soft = max(c, .22*smoothstep(1.,.2,d));
        }
        gl_FragColor = vec4(vC, vA*soft);
      }`,
  }));
  // from now on the large flakes look like this one. image: a canvas with a white snowflake
  m.wear = (image) => { const u = m.material.uniforms; u.uPaper.value?.dispose(); u.uPaper.value = new THREE.CanvasTexture(image); u.uOwn.value = 1; };
  m.frustumCulled = false; m.renderOrder = 8;
  return m;
}
