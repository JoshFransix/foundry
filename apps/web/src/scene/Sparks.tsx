import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  MathUtils,
  type PerspectiveCamera,
  ShaderMaterial,
  Vector3,
} from 'three'
import { rig } from '@/cast/rig'
import { SLOT } from './layout'
import { BLACKBODY } from './shaders/chunks'

const LIFE = 0.9

function seeded(count: number): Float32Array {
  const out = new Float32Array(count)
  let state = 0x9e3779b9
  for (let i = 0; i < count; i++) {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    out[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return out
}

/**
 * Sparks thrown off where the stream hits the flask. Every particle's path is a pure function of
 * time and its seed, worked out in the vertex shader, so the CPU only feeds two uniforms a frame.
 */
export function Sparks({ count }: { count: number }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    const seeds = seeded(count * 4)
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('seed', new BufferAttribute(seeds, 4))
    return g
  }, [count])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        name: 'M_Sparks',
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uEmit: { value: 0 },
          uOrigin: { value: new Vector3(SLOT.x, SLOT.y + 0.01, SLOT.z) },
          uScale: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute vec4 seed;
          uniform float uTime;
          uniform float uEmit;
          uniform vec3 uOrigin;
          uniform float uScale;
          varying float vLife;
          varying float vAlive;
          void main() {
            float life = fract(uTime / ${LIFE.toFixed(2)} + seed.x);
            float age = life * ${LIFE.toFixed(2)};
            float angle = seed.y * 6.2831853;
            float speed = 0.6 + seed.z * 1.6;
            vec3 velocity = vec3(cos(angle) * speed * 0.7, 1.1 + seed.z * 1.4, sin(angle) * speed * 0.7);
            vec3 p = uOrigin + velocity * age + vec3(0.0, -4.9, 0.0) * age * age;
            vAlive = step(seed.w, uEmit) * step(uOrigin.y - 0.02, p.y);
            vLife = life;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = vAlive * uScale * (1.0 - life * 0.6) * (0.006 + seed.w * 0.008) / -mv.z;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vLife;
          varying float vAlive;
          ${BLACKBODY}
          void main() {
            if (vAlive < 0.5) discard;
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            vec3 color = blackbody(mix(1750.0, 1050.0, vLife)) * 2.5;
            gl_FragColor = vec4(color * (1.0 - d * 2.0), 1.0);
          }
        `,
      }),
    [],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock, gl, camera }, delta) => {
    const hitting = rig.flow > 0.95 && rig.flow < 1.5 ? 1 : 0
    const u = material.uniforms
    u.uTime!.value = clock.elapsedTime
    u.uEmit!.value = MathUtils.damp(u.uEmit!.value as number, hitting, 6, delta)
    // Pixels per world unit at one metre, so a spark keeps its physical size at any distance.
    const fov = MathUtils.degToRad((camera as PerspectiveCamera).fov)
    u.uScale!.value = gl.domElement.height / (2 * Math.tan(fov / 2))
  })

  return <points name="Pour_Sparks" geometry={geometry} material={material} frustumCulled={false} />
}
