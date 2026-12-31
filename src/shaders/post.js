// The film look: brush strokes, glow, sun rays, colour, grain.
export const fullscreen = /* glsl */ `
varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

// Kuwahara filter: flattens detail into soft strokes while keeping edges, like paint.
export const paint = (R) => /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
#define R ${R}
void main(){
  vec3 m[4]; vec3 s[4]; for(int i=0;i<4;i++){ m[i]=vec3(0.); s[i]=vec3(0.); }
  for(int y=0;y<=R;y++) for(int x=0;x<=R;x++){
    vec2 o = vec2(float(x), float(y)); vec3 c;
    c = min(texture2D(tMap, vUv+uPx*o*vec2(-1.,-1.)).rgb, 8.); m[0]+=c; s[0]+=c*c;
    c = min(texture2D(tMap, vUv+uPx*o*vec2( 1.,-1.)).rgb, 8.); m[1]+=c; s[1]+=c*c;
    c = min(texture2D(tMap, vUv+uPx*o*vec2( 1., 1.)).rgb, 8.); m[2]+=c; s[2]+=c*c;
    c = min(texture2D(tMap, vUv+uPx*o*vec2(-1., 1.)).rgb, 8.); m[3]+=c; s[3]+=c*c;
  }
  float n = float((R+1)*(R+1)); vec3 col = vec3(0.); float w = 0.;
  for(int i=0;i<4;i++){
    vec3 a = m[i]/n, v = abs(s[i]/n-a*a);
    float k = 1./(1.+pow(60.*sqrt(v.r+v.g+v.b)/(.06+dot(a, vec3(.33))), 4.));
    col += a*(k+1e-5); w += k+1e-5;
  }
  gl_FragColor = vec4(col/w, 1.);
}`;

export const down = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uFirst;
vec3 g(vec2 o){ vec3 c = min(texture2D(tMap, vUv+uPx*o).rgb, 12.);
  if(uFirst > .5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.35, 1.3, l)*.85+.05; } return c; }
void main(){
  vec3 c = g(vec2(0.))*.25 + (g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125
    + (g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;
  gl_FragColor = vec4(c, 1.);
}`;

export const up = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform sampler2D tAdd; uniform vec2 uPx;
void main(){
  vec3 c = vec3(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    float w = (2.-abs(float(x)))*(2.-abs(float(y)))/16.;
    c += texture2D(tMap, vUv+uPx*vec2(float(x), float(y))).rgb*w;
  }
  gl_FragColor = vec4(c*.72+texture2D(tAdd, vUv).rgb, 1.);
}`;

export const finish = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D tMap, tGlow; uniform vec2 uSize, uSun; uniform float uTime, uFade, uGlow, uRays, uDim, uTall, uVeil;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 q = vUv-.5;
  vec3 c = texture2D(tMap, vUv).rgb;
  c.r = mix(c.r, texture2D(tMap, vUv+q*.0016).r, .8); c.b = mix(c.b, texture2D(tMap, vUv-q*.0016).b, .8);
  c += texture2D(tGlow, vUv).rgb*uGlow;
  if(uRays > .001){
    vec2 d = (uSun-vUv)/22., p = vUv+d*h(gl_FragCoord.xy+fract(uTime)); vec3 r = vec3(0.); float a = 1.;
    for(int i=0;i<20;i++){ r += texture2D(tGlow, p).rgb*a; a *= .93; p += d; }
    c += r*uRays*.009;
  }
  c *= mix(1., uDim, mix(smoothstep(.66, .12, vUv.x), smoothstep(.45, .85, vUv.y), uTall))*uVeil;
  c *= 1.08;
  c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);                         // filmic curve
  c = clamp(c, 0., 1.);
  float l = dot(c, vec3(.3,.59,.11));
  c = mix(c*vec3(.94,1.,1.07), c*vec3(1.04,1.,.95), smoothstep(.05,.7,l));  // cool shadows, warm lights
  c *= 1.-.55*pow(length(q*vec2(min(1., uSize.x/uSize.y*.62), 1.))*1.35, 2.6);
  c = mix(12.92*c, 1.055*pow(max(c, vec3(1e-5)), vec3(1./2.4))-.055, step(.0031308, c));
  float gr = h(floor(gl_FragCoord.xy/1.25)+floor(uTime*24.)*vec2(1.7,3.1))-.5;
  c += gr*.045*(1.-l*.6);
  gl_FragColor = vec4(max(c, 0.)*uFade, 1.);
}`;
