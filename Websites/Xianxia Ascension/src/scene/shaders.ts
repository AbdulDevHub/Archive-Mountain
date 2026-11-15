/** Custom shader materials (water, waterfall, sky). All include three.js fog so they sit in the haze. */
import * as THREE from 'three'

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), d = hash(i+vec2(1.,1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
`

const WORLD_VERTEX = /* glsl */ `
#include <fog_pars_vertex>
varying vec3 vWorld;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`

export function createWaterMaterial(deep: string, shallow: string, sky: string, opacity = 1, glint = 0, glintColor = '#ffd27a') {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(deep) },
        uShallow: { value: new THREE.Color(shallow) },
        uSky: { value: new THREE.Color(sky) },
        uOpacity: { value: opacity },
        uGlint: { value: glint },
        uGlintColor: { value: new THREE.Color(glintColor) },
      },
    ]),
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform float uOpacity;
      uniform float uGlint; uniform vec3 uGlintColor;
      varying vec3 vWorld; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - clamp(v.y, 0.0, 1.0), 2.5);
        vec2 p = vWorld.xz * vec2(0.22, 0.6);
        float r = vnoise(p + vec2(uTime*0.25, uTime*0.12)) * vnoise(p*1.9 - vec2(uTime*0.18, -uTime*0.1));
        float glint = smoothstep(0.5, 0.6, r);
        vec3 col = mix(uDeep, uShallow, 0.25 + 0.35*vnoise(vWorld.xz*0.02));
        col = mix(col, uSky, fres*0.45);
        col += glint * 0.3 * uSky;
        // optional bright sparkles (e.g. low sun on a river): small twinkling flecks, denser toward the horizon
        if (uGlint > 0.0) {
          float s = vnoise(vWorld.xz*vec2(2.2, 5.0) + vec2(uTime*0.7, -uTime*0.5)) * vnoise(vWorld.xz*vec2(3.6, 6.4) - vec2(uTime*0.6, uTime*0.4));
          float sparkle = smoothstep(0.6, 0.7, s) * (0.3 + 0.7*fres);
          col += uGlintColor * sparkle * uGlint;
        }
        gl_FragColor = vec4(col, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    transparent: opacity < 1,
    fog: true,
  })
}

export function createWaterfallMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    ]),
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime; uniform vec3 uColor;
      varying vec3 vWorld; varying vec2 vUv;
      ${NOISE}
      void main(){
        float s = vnoise(vec2(vUv.x*22.0, vUv.y*4.0 + uTime*2.6));
        s = s*0.6 + 0.4*vnoise(vec2(vUv.x*55.0, vUv.y*9.0 + uTime*4.0));
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float foot = smoothstep(0.0, 0.12, vUv.y);
        vec3 col = mix(uColor, vec3(1.0), smoothstep(0.35, 0.8, s));
        float a = edge * (0.45 + 0.5*s) * (0.6 + 0.4*foot);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  })
}

export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uSun: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 0.3, -1) },
      uStars: { value: 0 },
      uStorm: { value: 0 },
      uGlory: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSun; uniform vec3 uSunDir;
      uniform float uStars; uniform float uStorm; uniform float uGlory; uniform float uTime;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(uHorizon, uBottom, pow(clamp(-h*3.0, 0.0, 1.0), 0.6));
        // painterly streaks across the sky
        float streak = vnoise(vec2(atan(d.z, d.x)*3.0, h*18.0 + uTime*0.01));
        col *= 0.94 + 0.12*streak;
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSun * (pow(sd, 900.0)*3.0 + pow(sd, 40.0)*0.35 + pow(sd, 6.0)*0.18);
        if (uStars > 0.0) {
          vec2 sp = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * 180.0;
          float star = step(0.996, hash(floor(sp))) * smoothstep(0.0, 0.3, h);
          col += vec3(1.0, 0.85, 0.6) * star * uStars;
        }
        col = mix(col, col*vec3(0.25, 0.28, 0.4), uStorm);
        // ascension: the heavens open in gold, brightest straight up
        vec3 gold = mix(vec3(1.0, 0.62, 0.28), vec3(1.6, 1.3, 0.85), smoothstep(-0.1, 0.9, h));
        col = mix(col, gold, uGlory * (0.55 + 0.45 * smoothstep(0.0, 1.0, h)));
        col += vec3(1.4, 1.1, 0.7) * uGlory * pow(max(h, 0.0), 8.0);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
  })
}

/** Rolling sea of clouds seen from above: drifting fbm billows, lit tops and shaded hollows, soft edges. */
export function createCloudSeaMaterial(light: string, shadow: string, opacity = 1, low = false) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uTime: { value: 0 }, uOpacity: { value: opacity }, uLight: { value: new THREE.Color(light) }, uShadow: { value: new THREE.Color(shadow) } },
    ]),
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime; uniform float uOpacity; uniform vec3 uLight; uniform vec3 uShadow;
      varying vec3 vWorld; varying vec2 vUv;
      ${NOISE}
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < ${low ? 3 : 5}; i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
      void main(){
        vec2 p = vWorld.xz * 0.018 + vec2(uTime*0.012, uTime*0.006);
        ${low ? 'float f = fbm(p);' : 'float f = fbm(p + 0.6*vec2(fbm(p*0.7 + uTime*0.01), fbm(p*0.7 - 3.0)));'} // low quality: no domain warp, fewer octaves
        // billow height: tops catch the light, hollows sink into shadow
        vec3 col = mix(uShadow, uLight, smoothstep(0.28, 0.72, f));
        col += 0.12 * smoothstep(0.62, 0.8, f);
        float edge = 1.0 - smoothstep(0.38, 0.5, length(vUv - 0.5));
        float a = smoothstep(0.18, 0.42, f) * edge * uOpacity;
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: true,
  })
}
