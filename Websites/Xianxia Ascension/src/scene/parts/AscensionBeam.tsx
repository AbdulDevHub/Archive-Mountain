/** The pillar of heavenly light that falls on the cultivator during the ascension, plus a soft ground glow. */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ASCENSION_LIFT, ascensionElapsed, ascensionPhase, useQuality } from '../../store'

const HEIGHT = 420
/** Height of the seated figure's chest above its base, so the beam can part around it. */
const FIGURE_Y = 2

function beamMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 }, uGapY: { value: FIGURE_Y }, uColor: { value: new THREE.Color(color) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vY; varying vec3 vNormalV; varying vec3 vViewDir;
      void main(){
        vUv = uv;
        vY = position.y + ${HEIGHT / 2}.0;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uIntensity; uniform float uGapY; uniform vec3 uColor;
      varying vec2 vUv; varying float vY; varying vec3 vNormalV; varying vec3 vViewDir;
      void main(){
        // Facing ratio: 1 at the beam's centre line, 0 at its silhouette. Steep falloff = no visible edge.
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float core = pow(ndv, 4.0) * smoothstep(0.1, 0.7, ndv);
        // Fade in near the ground and out high in the sky.
        float v = smoothstep(0.0, 6.0, vY) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
        // Part around the figure so its silhouette stays readable inside the light.
        float gap = 1.0 - 0.8 * exp(-pow((vY - uGapY) / 3.5, 2.0));
        // Streaks of qi rushing upward.
        float streak = 0.8 + 0.2 * sin(vUv.x * 40.0 + vUv.y * 6.0 - uTime * 7.0);
        float a = core * v * gap * streak * uIntensity;
        // Brightness follows the falloff too, so bloom has no threshold edge to catch.
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  })
}

function glowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uIntensity: { value: 0 }, uColor: { value: new THREE.Color('#ffcf7a') } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity; uniform vec3 uColor;
      varying vec2 vUv;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        // A soft ring of light on the ground, fading out on both sides.
        float a = smoothstep(1.0, 0.55, r) * (0.35 + 0.65 * smoothstep(0.0, 0.5, r)) * uIntensity;
        gl_FragColor = vec4(uColor * a * 1.6, a);
      }
    `,
  })
}

export function AscensionBeam({ position }: { position: [number, number, number] }) {
  const outer = useMemo(() => beamMaterial('#ffd98a'), [])
  const inner = useMemo(() => beamMaterial('#fff1cc'), [])
  const ground = useMemo(glowMaterial, [])
  const low = useQuality() === 'low'
  useEffect(
    () => () => {
      outer.dispose()
      inner.dispose()
      ground.dispose()
    },
    [outer, inner, ground],
  )
  const group = useRef<THREE.Group>(null)
  const glowMesh = useRef<THREE.Mesh>(null)
  const glow = useRef(0)

  useFrame((state, dt) => {
    const e = ascensionElapsed()
    const phase = e === null ? null : ascensionPhase(e)
    // Fades out after the ending card closes rather than vanishing.
    glow.current = phase ? phase.beam : THREE.MathUtils.damp(glow.current, 0, 2.5, dt)
    const g = glow.current
    if (group.current) group.current.visible = g > 0.005
    if (g <= 0.005) return
    const t = state.clock.elapsedTime
    const gapY = FIGURE_Y + (phase ? phase.lift * ASCENSION_LIFT : 0)
    outer.uniforms.uIntensity.value = g * 0.9
    inner.uniforms.uIntensity.value = g * 1.3
    outer.uniforms.uTime.value = t
    inner.uniforms.uTime.value = t * 1.3
    outer.uniforms.uGapY.value = gapY
    inner.uniforms.uGapY.value = gapY
    ground.uniforms.uIntensity.value = g * (0.5 + Math.sin(t * 2.4) * 0.08)
    if (glowMesh.current) glowMesh.current.scale.setScalar(10 + g * 6 + Math.sin(t * 1.7) * 0.4)
  })

  return (
    <group ref={group} position={position} visible={false}>
      {!low && (
        <mesh material={outer} position={[0, HEIGHT / 2, 0]} frustumCulled={false}>
          <cylinderGeometry args={[6, 6, HEIGHT, 48, 1, true]} />
        </mesh>
      )}
      <mesh material={inner} position={[0, HEIGHT / 2, 0]} frustumCulled={false}>
        <cylinderGeometry args={[2, 2, HEIGHT, 32, 1, true]} />
      </mesh>
      <mesh ref={glowMesh} material={ground} position={[0, 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}
