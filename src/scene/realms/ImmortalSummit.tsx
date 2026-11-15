/**
 * Realm 5 (Immortal Summit): black peaks part around an eclipse whose gold corona lays a road of
 * light across a mirror-black lake. Gates stand along the road; the cultivator sits on a black dais
 * ringed by obelisks with glowing bands. The corona flares during the ascension.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Peak } from '../parts/Pillar'
import { Water } from '../parts/Water'
import { Petals } from '../parts/Petals'
import { Gate } from '../parts/Gate'
import { Instances, type Item } from '../parts/Instanced'
import { toon } from '../materials'
import { ascensionElapsed, ascensionPhase, useQuality } from '../../store'

export const SUMMIT_SPOT: [number, number, number] = [0, -1.6, 10]
const ECLIPSE: [number, number, number] = [0, 60, -400]
const ECLIPSE_R = 40
const GOLD = '#ffb347'

/** Shimmering road of reflected light on the water, narrowing toward the eclipse. Local plane: x across, y along. */
function roadMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new THREE.Color(GOLD) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uIntensity; uniform vec3 uColor;
      varying vec2 vUv;
      float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vnoise(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y);
      }
      void main(){
        // vUv.y = 0 near the dais, 1 at the far shore under the eclipse.
        float hw = mix(0.5, 0.14, vUv.y);
        float across = abs(vUv.x - 0.5) / hw;
        float band = 1.0 - smoothstep(0.15, 1.0, across);
        float core = exp(-across * across * 6.0);
        // soft ripple glints: long thin streaks across the road that drift toward the viewer
        float n1 = vnoise(vec2(vUv.x * 18.0, vUv.y * 420.0 + uTime * 2.0));
        float n2 = vnoise(vec2(vUv.x * 46.0 + 9.0, vUv.y * 900.0 + uTime * 3.4));
        float glint = smoothstep(0.55, 0.9, n1 * 0.6 + n2 * 0.4);
        float a = (band * (0.12 + 0.9 * glint) + core * 0.25) * smoothstep(0.0, 0.06, vUv.y) * uIntensity;
        gl_FragColor = vec4(uColor * a * 1.8, a);
      }
    `,
  })
}

/** Corona behind the eclipse: bright at the disc's edge, fading out wide, with slow faint streamers. */
function haloMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new THREE.Color('#ff9a2e') } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uIntensity; uniform vec3 uColor;
      varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        // The plane is 6 disc radii wide, so the disc's edge sits at r = 1/3.
        float d = max(0.0, r - 0.333);
        float ang = atan(p.y, p.x);
        float streak = 0.75 + 0.25 * sin(ang * 22.0 + sin(ang * 5.0 + uTime * 0.2) * 2.0);
        float a = (exp(-d * 14.0) * 1.1 + exp(-d * 4.0) * 0.45 * streak) * smoothstep(1.0, 0.7, r) * uIntensity;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.85, 0.55), exp(-d * 20.0)) * a * 1.4, a);
      }
    `,
  })
}

/** Obelisks around the dais: back half only, with a gap behind the figure so the road and eclipse stay in view. */
const OBELISKS = [0, 1, 2, 4, 5, 6].map((i) => {
  const a = Math.PI * (0.95 + (i / 6) * 1.1) // from left, round the back, to right
  const h = 11 + (i % 2) * 4
  return { x: SUMMIT_SPOT[0] + Math.cos(a) * 17, z: SUMMIT_SPOT[2] + Math.sin(a) * 15, h }
})

export function ImmortalSummit() {
  const low = useQuality() === 'low'
  // The eclipse sits beyond the fog distance, so its parts ignore fog (the sky's sun glows around it as the corona).
  const ringBase = useMemo(() => new THREE.Color('#ff9a2e'), [])
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a2e').multiplyScalar(3), toneMapped: false, fog: false }), [])
  const dark = useMemo(() => new THREE.MeshBasicMaterial({ color: '#030202', fog: false }), [])
  const black = toon('#121014')
  const blackStone = toon('#1c1814')
  const goldGlow = useMemo(() => toon(GOLD, { emissive: new THREE.Color(GOLD), emissiveIntensity: 2.2, toneMapped: false }), [])
  const road = useMemo(roadMaterial, [])
  const halo = useMemo(haloMaterial, [])
  useEffect(
    () => () => {
      road.dispose()
      halo.dispose()
      ringMat.dispose()
      dark.dispose()
    },
    [road, halo, ringMat, dark],
  )

  // The eclipse's corona and its road of light flare as the heavens open for the ascension.
  const glory = useRef(0)
  useFrame((state, dt) => {
    const e = ascensionElapsed()
    glory.current = e === null ? Math.max(0, glory.current - dt * 0.6) : ascensionPhase(e).glory
    const g = glory.current
    ringMat.color.copy(ringBase).multiplyScalar(1.4 + g * 6)
    road.uniforms.uTime.value = state.clock.elapsedTime
    road.uniforms.uIntensity.value = 1 + g * 1.5
    halo.uniforms.uTime.value = state.clock.elapsedTime
    halo.uniforms.uIntensity.value = 1.2 + g * 1.4 + Math.sin(state.clock.elapsedTime * 0.6) * 0.05
  })

  const { bands, blocks } = useMemo(() => {
    const bands: Item[] = []
    const blocks: Item[] = []
    for (const o of OBELISKS) {
      blocks.push({ p: [o.x, -2 + o.h / 2, o.z], r: [0, Math.atan2(o.x, o.z), 0], s: [1.6, o.h, 1.6] })
      for (let k = 1; k <= 3; k++) bands.push({ p: [o.x, -2 + (o.h * k) / 4, o.z], r: [0, Math.atan2(o.x, o.z), 0], s: [1.75, 0.22, 1.75] })
      bands.push({ p: [o.x, -2 + o.h + 0.5, o.z], r: [0, Math.PI / 4, 0], s: [0.9, 0.9, 0.9] })
    }
    return { bands, blocks }
  }, [])

  return (
    <group>
      <Water position={[0, -2, -140]} size={[700, 620]} deep="#020101" shallow="#0d0603" sky="#5a2a0c" />

      {/* peaks part in a V so the eclipse sits in the gap */}
      <Peak position={[-78, -2, -210]} radius={60} height={150} seed={6} low="#050404" high="#1f150d" top="#3a2610" />
      <Peak position={[82, -2, -220]} radius={64} height={160} seed={8} low="#050404" high="#1f150d" top="#3a2610" />
      <Peak position={[-160, -2, -180]} radius={50} height={90} seed={7} low="#050404" high="#140e0a" />
      <Peak position={[170, -2, -190]} radius={55} height={100} seed={9} low="#050404" high="#140e0a" />
      <Peak position={[-40, -2, -340]} radius={45} height={38} seed={11} low="#050404" high="#120c08" />
      <Peak position={[50, -2, -350]} radius={50} height={34} seed={12} low="#050404" high="#120c08" />

      {/* the eclipse: halo, corona ring and the black sun */}
      <group position={ECLIPSE}>
        <mesh material={halo} position={[0, 0, -2]}>
          <planeGeometry args={[ECLIPSE_R * 6, ECLIPSE_R * 6]} />
        </mesh>
        <mesh material={ringMat} position={[0, 0, -0.5]}>
          <ringGeometry args={[ECLIPSE_R - 0.3, ECLIPSE_R + 0.9, 128]} />
        </mesh>
        <mesh material={dark}>
          <circleGeometry args={[ECLIPSE_R, 96]} />
        </mesh>
      </group>
      {/* its road of light across the lake */}
      <mesh material={road} position={[0, -1.95, (SUMMIT_SPOT[2] + ECLIPSE[2]) / 2 - 8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[46, SUMMIT_SPOT[2] - ECLIPSE[2] - 16]} />
      </mesh>

      {/* gates along the road */}
      {[-40, -100, -170].map((z, i) => (
        <Gate key={z} position={[0, -2, z]} width={18 + i * 4} height={15 + i * 4} post="#2a1f1c" roof="#141012" trim="#e0a040" glow={GOLD} />
      ))}

      {/* the dais and its ring of obelisks */}
      <mesh material={blackStone} position={[0, -2.1, SUMMIT_SPOT[2]]} scale={[11, 1, 11]}>
        <cylinderGeometry args={[1, 1.06, 1, 8]} />
      </mesh>
      <mesh material={black} position={[0, -1.75, SUMMIT_SPOT[2]]} scale={[8, 0.3, 8]}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
      </mesh>
      <mesh material={goldGlow} position={[0, -1.58, SUMMIT_SPOT[2]]} rotation={[-Math.PI / 2, 0, Math.PI / 8]}>
        <ringGeometry args={[8.6, 9.1, 8]} />
      </mesh>
      <Instances items={blocks} material={black} />
      <Instances items={bands} material={goldGlow} />

      <Petals center={[0, 25, -60]} size={[220, 60, 180]} count={low ? 120 : 300} colors={['#ffb347', '#ff8a1e', '#ffd27a']} fall={-0.8} glow />
    </group>
  )
}

export const summitSpot = (): [number, number, number] => SUMMIT_SPOT
