/** Arched stone bridge with balustrades and optional lanterns at the ends. Spans along local X. */
import { useMemo } from 'react'
import { toon } from '../materials'
import { Instances, type Item } from './Instanced'
import { Lantern } from './Pagoda'

export function ArchBridge({
  position,
  rotation = 0,
  length = 24,
  rise = 5,
  width = 4,
  deck = '#c9c4b8',
  rail = '#e7e2d6',
  lantern,
}: {
  position: [number, number, number]
  rotation?: number
  length?: number
  rise?: number
  width?: number
  deck?: string
  rail?: string
  /** Lantern colour; omit for none. */
  lantern?: string
}) {
  const { planks, rails, posts, arch } = useMemo(() => {
    const n = Math.max(10, Math.round(length / 1.2))
    const planks: Item[] = []
    const rails: Item[] = []
    const posts: Item[] = []
    const arch: Item[] = []
    const seg = (length / n) * 1.08
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const x = (t - 0.5) * length
      const y = rise * Math.sin(Math.PI * t)
      const slope = Math.atan((rise * Math.PI * Math.cos(Math.PI * t)) / length)
      planks.push({ p: [x, y, 0], r: [0, 0, slope], s: [seg, 0.45, width] })
      // the arch ring under the deck, thicker toward the ends
      arch.push({ p: [x, y - 1.1 - (1 - Math.sin(Math.PI * t)) * 0.8, 0], r: [0, 0, slope], s: [seg, 1.6 + (1 - Math.sin(Math.PI * t)) * 1.6, width * 0.82] })
      for (const side of [-1, 1]) {
        rails.push({ p: [x, y + 1.05, side * (width / 2 - 0.15)], r: [0, 0, slope], s: [seg, 0.18, 0.22] })
        if (i % 3 === 0 || i === n - 1) posts.push({ p: [x, y + 0.6, side * (width / 2 - 0.15)], s: [0.3, 1.2, 0.3] })
      }
    }
    return { planks, rails, posts, arch }
  }, [length, rise, width])

  const deckM = toon(deck)
  const railM = toon(rail)
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Instances items={planks} material={deckM} />
      <Instances items={arch} material={deckM} />
      <Instances items={rails} material={railM} />
      <Instances items={posts} material={railM} />
      {lantern && (
        <>
          <Lantern position={[-length / 2 + 0.6, 0.2, width / 2 + 0.4]} color={lantern} height={2.6} />
          <Lantern position={[length / 2 - 0.6, 0.2, width / 2 + 0.4]} color={lantern} height={2.6} />
          <Lantern position={[-length / 2 + 0.6, 0.2, -width / 2 - 0.4]} color={lantern} height={2.6} />
          <Lantern position={[length / 2 - 0.6, 0.2, -width / 2 - 0.4]} color={lantern} height={2.6} />
        </>
      )}
    </group>
  )
}
