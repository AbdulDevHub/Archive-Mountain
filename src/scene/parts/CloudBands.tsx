import { useMemo } from 'react'
import * as THREE from 'three'
import { Cloud, Clouds } from '@react-three/drei'
import { REALM_SPACING } from '../layout'
import { PALETTES } from '../realms/palettes'
import { rng } from '../noise'
import { useQuality, useUI } from '../../store'

/** Cloud tint for the band above realm i (light enough to read as cloud under any palette). */
const BAND_COLORS = ['#f0d2ad', '#ece0f2', '#e2f1f3', '#f4f7fc', '#d8c3b0']

let puffUrl: string | null = null
/** Soft procedural cloud puff (no external texture download). */
function cloudTexture(): string {
  if (puffUrl) return puffUrl
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const r = rng(5)
  for (let i = 0; i < 14; i++) {
    const x = size / 2 + (r() - 0.5) * size * 0.45
    const y = size / 2 + (r() - 0.5) * size * 0.35
    const rad = size * (0.18 + r() * 0.2)
    const grad = g.createRadialGradient(x, y, 0, x, y, rad)
    grad.addColorStop(0, 'rgba(255,255,255,0.55)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, size, size)
  }
  puffUrl = c.toDataURL('image/png')
  return puffUrl
}

/**
 * Cloud decks between realms (the camera flies through them) and a thick ceiling
 * above the highest unlocked realm that hides what is still locked.
 * Unlit (basic) material: lit puffs showed only their dark undersides from below.
 */
export function CloudBands() {
  const maxView = useUI((s) => s.maxView)
  const viewRealm = useUI((s) => s.viewRealm)
  const breakthrough = useUI((s) => s.breakthrough)
  const low = useQuality() === 'low'
  const texture = useMemo(() => cloudTexture(), [])

  // Bands sit between realm i and i+1. Render only those near the camera.
  const top = breakthrough ? breakthrough.to : maxView
  const focus = breakthrough ? [breakthrough.from, breakthrough.to] : [viewRealm, viewRealm]
  const bands: number[] = []
  for (let i = 0; i <= Math.min(top, PALETTES.length - 2); i++) {
    if (i >= focus[0] - 1 && i <= focus[1]) bands.push(i)
  }

  // Unlit puffs: lit ones showed only their dark undersides from below.
  return (
    <Clouds material={THREE.MeshBasicMaterial} texture={texture} limit={low ? 260 : 700} frustumCulled={false}>
      {bands.map((i) => {
        const locked = i >= top
        const y = i * REALM_SPACING + REALM_SPACING * (locked ? 0.42 : 0.55)
        const r = rng(i * 7 + 1)
        const color = locked ? '#f4f1ff' : BAND_COLORS[i]
        const count = low ? 4 : locked ? 9 : 7
        return Array.from({ length: count }, (_, k) => (
          <Cloud
            key={`${i}-${k}`}
            seed={i * 100 + k}
            position={[(r() - 0.5) * 220, y + (r() - 0.5) * 14, -40 - r() * 160]}
            bounds={[60, 8, 30]}
            segments={low ? 10 : locked ? 26 : 18}
            volume={locked ? 34 : 26}
            smallestVolume={0.4}
            color={color}
            fade={60}
            opacity={locked ? 0.9 : 0.6}
            speed={0.08}
            growth={4}
          />
        ))
      })}
    </Clouds>
  )
}
