import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  type PerspectiveCamera,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three'
import { rig } from '@/cast/rig'
import { CRUCIBLE, FURNACE, SLOT } from './layout'
import { NOISE } from './shaders/chunks'

interface PostProps {
  samples: number
  shimmer: boolean
}

const SOURCES = 3
const furnaceMouth = new Vector3(FURNACE.x, FURNACE.mouthY + 0.3, FURNACE.z + FURNACE.radius)
const crucibleTop = new Vector3(CRUCIBLE.x, CRUCIBLE.axleY + 0.3, CRUCIBLE.z)
const flask = new Vector3(SLOT.x, SLOT.y + 0.05, SLOT.z)

/**
 * The only post pass: heat shimmer masked to whatever is hot on screen, then tone mapping, vignette
 * and grain, all in one fullscreen draw over a half float copy of the scene.
 */
export function Post({ samples, shimmer }: PostProps) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const target = useMemo(
    () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples, depthBuffer: true }),
    [samples],
  )

  const pass = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2))
    const material = new ShaderMaterial({
      name: 'M_Post',
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: null },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uResolution: { value: new Vector2() },
        uShimmer: { value: shimmer ? 1 : 0 },
        uSources: { value: Array.from({ length: SOURCES }, () => new Vector4()) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform float uTime;
        uniform float uAspect;
        uniform vec2 uResolution;
        uniform float uShimmer;
        uniform vec4 uSources[${SOURCES}];
        varying vec2 vUv;
        ${NOISE}
        void main() {
          vec2 uv = vUv;
          float mask = 0.0;
          for (int i = 0; i < ${SOURCES}; i++) {
            vec4 s = uSources[i];
            vec2 d = uv - s.xy;
            d.x *= uAspect;
            d.y = (d.y - s.z * 0.9) * 0.55;
            mask += s.w * smoothstep(s.z * 1.7, 0.0, length(d));
          }
          mask = min(mask, 1.0) * uShimmer;
          vec2 wobble = vec2(
            valueNoise(uv * vec2(46.0, 20.0) + vec2(0.0, -uTime * 2.4)),
            valueNoise(uv * vec2(38.0, 16.0) + vec2(7.3, -uTime * 1.9))
          ) - 0.5;
          uv += wobble * 0.007 * mask;

          gl_FragColor = vec4(texture2D(tScene, uv).rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>

          vec2 v = (vUv - 0.5) * vec2(uAspect * 0.8, 1.0);
          gl_FragColor.rgb *= mix(0.6, 1.0, smoothstep(0.95, 0.3, length(v)));
          gl_FragColor.rgb += (hash12(vUv * uResolution + fract(uTime * 7.0) * 113.0) - 0.5) * 0.045;
        }
      `,
    })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    return { mesh, material, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1) }
  }, [shimmer])

  useEffect(() => {
    const w = Math.floor(size.width * dpr)
    const h = Math.floor(size.height * dpr)
    target.setSize(w, h)
    pass.material.uniforms.uResolution!.value.set(w, h)
    pass.material.uniforms.uAspect!.value = size.width / size.height
  }, [size, dpr, target, pass])

  useEffect(
    () => () => {
      target.dispose()
      pass.mesh.geometry.dispose()
      pass.material.dispose()
    },
    [target, pass],
  )

  const projected = useMemo(() => new Vector3(), [])

  useFrame(({ scene, camera, clock }) => {
    const u = pass.material.uniforms
    u.uTime!.value = clock.elapsedTime
    u.tScene!.value = target.texture

    if (shimmer) {
      const cam = camera as PerspectiveCamera
      const tanHalf = Math.tan((cam.fov * Math.PI) / 360)
      const sources = u.uSources!.value as Vector4[]
      const place = (out: Vector4, world: Vector3, radius: number, strength: number) => {
        projected.copy(world).project(cam)
        const distance = cam.position.distanceTo(world)
        const visible = projected.z < 1 && strength > 0
        out.set(
          projected.x * 0.5 + 0.5,
          projected.y * 0.5 + 0.5,
          (radius / (distance * tanHalf)) * 0.5,
          visible ? strength : 0,
        )
      }
      place(sources[0]!, furnaceMouth, 0.7, 1)
      place(sources[1]!, crucibleTop, 0.35, 0.8 * (1 - rig.fill * 0.7))
      place(sources[2]!, flask, 0.3, rig.fill * Math.max(rig.heat - 0.2, 0))
    }

    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.render(pass.mesh, pass.camera)
  }, 1)

  return null
}
