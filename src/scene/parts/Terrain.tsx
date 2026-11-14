import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { noise2 } from '../noise'
import { toonVertex } from '../materials'

export interface TerrainProps {
  width: number
  depth: number
  segments?: number
  height: (x: number, z: number) => number
  /** Colour by height and slope (0 = flat, 1 = vertical). */
  paint: (h: number, slope: number, x: number, z: number) => THREE.Color
  /** World-space centre of the field (heights are sampled in world x/z). */
  center?: [number, number]
}

/** Height-field ground with painted vertex colours. */
export function Terrain({ width, depth, segments = 140, height, paint, center = [0, 0] }: TerrainProps) {
  const geometry = useMemo(() => {
    const segZ = Math.round((segments * depth) / width)
    const g = new THREE.PlaneGeometry(width, depth, segments, segZ)
    g.rotateX(-Math.PI / 2)
    g.translate(center[0], 0, center[1])
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
    g.computeVertexNormals()
    const nor = g.attributes.normal
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const c = paint(pos.getY(i), 1 - nor.getY(i), x, z)
      c.offsetHSL(0, 0, (noise2(x * 0.4, z * 0.4) - 0.5) * 0.08)
      colors.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [width, depth, segments, height, paint, center[0], center[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={toonVertex()} />
}
