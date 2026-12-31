// Light, mist and noise shared by everything in the picture.
export const common = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3  uL;        // position of the main light: the lantern, later the sun
uniform vec3  uLc;       // its colour and strength
uniform float uPoint;    // 1 = lantern that fades with distance, 0 = sun
uniform vec3  uAmb;      // light from the sky
uniform vec3  uFog1;     // mist colour near the ground
uniform vec3  uFog2;     // mist colour higher up
uniform float uFogD;     // mist thickness
uniform vec3  uTr[10];   // nearest trunks that cast shadows: x, z, radius

float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03+17.1; a *= .5; } return s; }

vec3 mistColour(vec3 dir){
  vec3 c = mix(uFog1, uFog2, smoothstep(-.02, .55, dir.y));
  if(uPoint < .5){ float s = max(dot(dir, normalize(uL-cameraPosition)), 0.); c += uLc*(.05*pow(s, 6.)+.10*pow(s, 40.)); }
  return c;
}
vec3 mist(vec3 c, vec3 wp){
  vec3 v = wp-cameraPosition; float d = length(v);
  float low = exp(-max(wp.y, 0.)*.16);
  float f = 1.-exp(-pow(d*uFogD*(.72+.5*low), 1.5));
  return mix(c, mistColour(v/d), f);
}
vec3 lightAt(vec3 wp, vec3 n, float wrap){
  vec3 l = uL-wp; float d = length(l); l /= d;
  float a = mix(1., 1./(1.+.42*d*d), uPoint);
  return uLc*a*max((dot(n, l)+wrap)/(1.+wrap), 0.);
}
// long shadows of tree trunks across the snow
float shadowAt(vec3 wp){
  vec2 p = wp.xz, s = uL.xz, v = p-s; float len = length(v); v /= len;
  float sh = 1.;
  for(int i=0;i<10;i++){
    if(uTr[i].z <= 0.) continue;
    vec2 r = uTr[i].xy-s; float al = dot(r, v);
    if(al > .05 && al < len){
      float perp = abs(r.x*v.y-r.y*v.x), behind = len-al;
      float soft = uTr[i].z*(1.+behind*mix(.05,.12,uPoint));
      sh *= 1.-(1.-smoothstep(soft*.55, soft*1.25, perp))*exp(-behind*.09)*smoothstep(0.,.25,behind);
    }
  }
  return sh;
}
`;
