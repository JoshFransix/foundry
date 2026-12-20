import { Environment, Lightformer } from '@react-three/drei'
import { FURNACE, ROOM } from './layout'

/**
 * Baked once into a small cube map. It stands in for light bouncing off the walls, so shapes read
 * in the dark while the furnace stays the only direct light.
 */
export function Bounce() {
  return (
    <Environment frames={1} resolution={64} environmentIntensity={0.55}>
      <Lightformer
        form="rect"
        color="#ff7a2e"
        intensity={1.4}
        position={[FURNACE.x, 1.4, FURNACE.z + 1.5]}
        scale={[3, 2, 1]}
      />
      <Lightformer
        form="rect"
        color="#7d8ea1"
        intensity={0.9}
        position={[1, 4.8, ROOM.back + 0.5]}
        scale={[16, 2.6, 1]}
      />
      <Lightformer
        form="rect"
        color="#3a2a20"
        intensity={0.6}
        position={[0, -0.5, 0]}
        rotation-x={Math.PI / 2}
        scale={[20, 20, 1]}
      />
    </Environment>
  )
}
