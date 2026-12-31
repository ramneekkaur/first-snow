import * as THREE from 'three';
import * as S from './shaders/post.js';

const quad = new THREE.PlaneGeometry(2, 2);
const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({
  vertexShader: S.fullscreen, fragmentShader, uniforms, depthTest: false, depthWrite: false,
});
const v = (value) => ({ value });

// Quality levels. The film steps down by itself if a device can't keep up.
export const LEVELS = [
  { pixels: 1.7e6, brush: 3 },
  { pixels: 1.0e6, brush: 2 },
  { pixels: 0.6e6, brush: 2 },
  { pixels: 0.36e6, brush: 0 },
];

export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const mesh = new THREE.Mesh(quad); mesh.frustumCulled = false; scene.add(mesh);
  const target = (depth) => new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  const main = target(true), painted = target(false);
  const N = 6, downs = Array.from({ length: N }, () => target(false)), ups = Array.from({ length: N - 1 }, () => target(false));
  const brushes = { 2: 0, 3: 0 };
  for (const r of [2, 3]) brushes[r] = pass(S.paint(r), { tMap: v(null), uPx: v(new THREE.Vector2()) });
  const mDown = pass(S.down, { tMap: v(null), uPx: v(new THREE.Vector2()), uFirst: v(0) });
  const mUp = pass(S.up, { tMap: v(null), tAdd: v(null), uPx: v(new THREE.Vector2()) });
  const mEnd = pass(S.finish, {
    tMap: v(null), tGlow: v(null), uSize: v(new THREE.Vector2()), uSun: v(new THREE.Vector2()),
    uTime: v(0), uFade: v(0), uGlow: v(0.5), uRays: v(0), uDim: v(1), uTall: v(0), uVeil: v(1),
  });
  let brush = 3;
  const run = (m, to) => { mesh.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };

  return {
    main, look: mEnd.uniforms,
    resize(w, h, b) {
      brush = b; main.setSize(w, h); painted.setSize(w, h); mEnd.uniforms.uSize.value.set(w, h);
      downs.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
      ups.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    },
    render() {
      let src = main;
      if (brush) {
        const m = brushes[brush]; m.uniforms.tMap.value = main.texture; m.uniforms.uPx.value.set(1 / main.width, 1 / main.height);
        run(m, painted); src = painted;
      }
      let from = src;
      downs.forEach((t, i) => {
        mDown.uniforms.tMap.value = from.texture; mDown.uniforms.uPx.value.set(1 / from.width, 1 / from.height);
        mDown.uniforms.uFirst.value = i ? 0 : 1; run(mDown, t); from = t;
      });
      for (let i = N - 2; i >= 0; i--) {
        mUp.uniforms.tMap.value = from.texture; mUp.uniforms.uPx.value.set(1 / from.width, 1 / from.height);
        mUp.uniforms.tAdd.value = downs[i].texture; run(mUp, ups[i]); from = ups[i];
      }
      mEnd.uniforms.tMap.value = src.texture; mEnd.uniforms.tGlow.value = from.texture;
      run(mEnd, null);
    },
  };
}
