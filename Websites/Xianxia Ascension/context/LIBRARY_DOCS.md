# Library Docs

> Project-specific usage rules for the third-party libraries Ascension relies on, to avoid outdated APIs.
> Check current docs (context7) before using an API not listed here, then add the rule below.

## @react-three/fiber v9 (React 19)
- Animate in `useFrame((state, delta) => …)`; mutate refs, never set React state per frame.
- Use `delta`-based easing (`THREE.MathUtils.damp`) so motion is frame-rate independent.
- Instanced repeats (petals, trees, pillars) via `<instancedMesh>`; set matrices once in `useLayoutEffect`.

## @react-three/drei
- `Sky` is not used (palette gradients instead). Use `Float`, `Sparkles`, `Clouds/Cloud` (needs `<Clouds material={THREE.MeshLambertMaterial}>` wrapper), `Text`, `PerformanceMonitor`.

## @react-three/postprocessing
- `<EffectComposer>` with `Bloom` (mipmapBlur) + `Vignette` only; disabled in low quality mode.

## Dexie v4 + dexie-react-hooks
- Reactive reads with `useLiveQuery(() => db.logs.toArray(), [])` — returns `undefined` while loading.
- Writes wrap multi-table changes in `db.transaction('rw', db.habits, db.logs, db.meta, …)`.
- Tests use `fake-indexeddb/auto`.
