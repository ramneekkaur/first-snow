// The far background: night mist in the forest, then mountains, a sea of mist and the sunrise.
import * as THREE from 'three';
import { common } from '../shaders/common.js';
import { OTHERS, TURN } from '../timeline.js';

export function createSky(U) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { ...U, uInv: { value: new THREE.Matrix4() }, uValley: { value: 0 }, uDawn: { value: 0 }, uSunE: { value: 0 }, uLights: { value: 0 }, uWalked: { value: 0 } },
    depthWrite: false, depthTest: false,
    vertexShader: `varying vec4 vF; uniform mat4 uInv; void main(){ vF = uInv*vec4(position.xy, 1., 1.); gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: `${common}
      varying vec4 vF; uniform float uValley, uDawn, uSunE, uLights, uWalked;
      const float SA = .17;                                       // where the sun comes up
      float ridge(float x){ float s = 0., a = .5; for(int i=0;i<5;i++){ float n = 1.-abs(noise(vec2(x, 3.7*float(i)))*2.-1.); s += a*n*n; x = x*2.07+3.1; a *= .5; } return s; }
      float facets(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ float n = 1.-abs(noise(p)*2.-1.); s += a*n; p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }

      vec3 forestSky(vec3 d){
        vec3 c = mistColour(d);
        float a = d.x/max(-d.z,.05), e = d.y/max(-d.z,.05);
        for(int i=0;i<3;i++){                                      // far treelines, almost lost in the mist
          float k = float(i), f = 9.+k*7., h = .30-k*.055+.10*noise(vec2(a*f*.4, k*9.));
          float t = abs(fract(a*f+noise(vec2(floor(a*f), k)))*2.-1.);
          h += (1.-t)*.09*(.4+noise(vec2(floor(a*f), k+4.)));
          c = mix(c, uFog1*(.80-.1*k), smoothstep(.02,-.02, e-h)*.5*smoothstep(-.1,.2,e));
        }
        return c;
      }
      // other people with lanterns, each on their own path far below: x, y, walking direction
      vec3 lanterns(vec2 p){
        vec3 w[${OTHERS.length}]; ${OTHERS.map((o, i) => `w[${i}] = vec3(${o.map((v) => v.toFixed(3)).join()});`).join(' ')}
        vec3 c = vec3(0.);
        for(int i=0;i<${OTHERS.length};i++){
          float k = float(i), size = mix(1.15, .6, smoothstep(-.06,.09,w[i].y)), on = smoothstep(k*${TURN[0]}, k*${TURN[0]}+${TURN[1]}, uLights);   // they appear one after another
          vec2 q = p-w[i].xy-vec2(w[i].z*uWalked*.0028*size, .0012*sin(uTime*.5+k*2.));
          float r = length(q)/size, flick = .88+.12*sin(uTime*(5.+k*.7)+k*9.);
          c += on*flick*size*(vec3(6.5,3.3,1.1)*smoothstep(.0052,.0022,r)+vec3(1.,.42,.12)*(.55*exp(-r*130.)+.10*exp(-r*34.)));
        }
        return c;
      }
      vec3 valley(vec3 d){
        float z = max(-d.z, .05), a = d.x/z, e = d.y/z;
        vec2 toSun = vec2((a-SA), e-uSunE); float s = length(toSun);
        vec3 top = mix(vec3(.010,.022,.062), vec3(.026,.062,.175), uDawn), mid = mix(vec3(.022,.048,.110), vec3(.17,.12,.215), uDawn), low = mix(vec3(.050,.085,.165), vec3(.62,.27,.15), uDawn);
        vec3 sky = mix(mix(low, mid, smoothstep(.08,.30,e)), top, smoothstep(.24,.78,e));
        sky += vec3(1.,.55,.22)*exp(-s*3.6)*.42*uDawn + vec3(1.,.66,.32)*exp(-s*12.)*.9*uDawn;
        sky += vec3(11.,7.,3.2)*smoothstep(.030,.022,s)*uDawn;
        vec2 cp = vec2(a*1.5+uTime*.004, e*8.5); float cl = smoothstep(.46,.82, fbm(cp+fbm(cp*1.7)*.8))*smoothstep(.12,.32,e)*smoothstep(.95,.4,e);
        vec3 lit = mix(vec3(.030,.045,.085), mix(vec3(.80,.30,.20), vec3(.30,.17,.24), smoothstep(.15,.6,e)), uDawn);
        sky = mix(sky, lit*(1.+1.4*exp(-s*2.6)*uDawn), cl*.62);
        vec2 sp = vec2(a,e)*150.; float st = hash21(floor(sp)); vec2 fp = fract(sp)-.5;
        sky += step(.985, st)*smoothstep(.3,.0,length(fp))*(1.-uDawn)*smoothstep(.12,.4,e)*vec3(.7,.8,1.)*(.4+.6*sin(uTime*2.+st*400.));
        vec3 c = sky;
        for(int i=0;i<5;i++){
          float k = float(i), t = k/4.;                            // 0 far, 1 near
          float x = a*mix(2.1,1.5,t)+k*5.37, base = mix(.105,-.13,t), amp = mix(.17,.13,t);
          float peak = i < 2 ? .10*exp(-pow((a+.34)*3.2,2.)) : 0.;
          float h = base+amp*ridge(x)+peak;
          float cover = smoothstep(.0025,-.0025, e-h);
          if(cover > 0.){
            float depth = h-e; vec2 q = vec2(x*3.4, depth*13.+k*3.);
            float f0 = facets(q), f1 = facets(q+vec2(.09,-.05));
            float slope = clamp((f0-f1)*8.*clamp((SA-a)*5.,-1.,1.)+.34, 0., 1.);
            vec3 shadow = mix(vec3(.030,.055,.115), vec3(.060,.075,.180), uDawn)*(.6+.7*f0);
            vec3 light = mix(vec3(.055,.090,.165), vec3(.78,.36,.24), uDawn);
            float rock = smoothstep(.52,.40,f0)*mix(.25,.7,t);
            vec3 m = mix(shadow, light, slope*slope*(1.-.45*t))*(1.-rock*.6);
            float near = exp(-pow(abs(a-SA)*2.7,2.));
            vec3 air = mix(vec3(.040,.070,.140), mix(vec3(.135,.120,.245), vec3(.60,.285,.165), near), uDawn);
            m = mix(m, air, mix(.66,.10,t));
            float m1 = fbm(vec2(a*3.2+uTime*.006*(1.+k), depth*9.-k*2.)); // mist lying in the valleys
            m = mix(m, air*1.12, smoothstep(.015,.15,depth+(m1-.5)*.12)*mix(.60,.80,t));
            c = mix(c, m, cover);
          }
        }
        if(uLights > 0.) c += lanterns(vec2(a, e));
        return c;
      }
      void main(){ vec3 d = normalize(vF.xyz/vF.w-cameraPosition); gl_FragColor = vec4(uValley > .5 ? valley(d) : forestSky(d), 1.); }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}
export const SUN_ANGLE = 0.17;
