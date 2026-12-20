import { DoubleSide, FrontSide, type IUniform, ShaderMaterial } from 'three'
import { BLACKBODY, NOISE } from './chunks'

export interface MoltenUniforms {
  [name: string]: IUniform<number>
  uTime: IUniform<number>
  uHeat: IUniform<number>
  uGain: IUniform<number>
  /** Noise scroll speed along the surface's v direction; the pour stream runs fast. */
  uFlow: IUniform<number>
  uScale: IUniform<number>
  /** Visible stretch of a stream along its length: x is the tail, y the head. */
  uHead: IUniform<number>
  uTail: IUniform<number>
  /** Hotter in the middle of the surface, the way metal cools at its edges first. */
  uCore: IUniform<number>
}

export type MoltenMaterial = ShaderMaterial & { uniforms: MoltenUniforms }

interface MoltenOptions {
  name: string
  heat?: number
  gain?: number
  flow?: number
  scale?: number
  core?: number
  stream?: boolean
}

export function createMolten({
  name,
  heat = 1,
  gain = 1,
  flow = 0.15,
  scale = 6,
  core = 0.35,
  stream = false,
}: MoltenOptions): MoltenMaterial {
  const uniforms: MoltenUniforms = {
    uTime: { value: 0 },
    uHeat: { value: heat },
    uGain: { value: gain },
    uFlow: { value: flow },
    uScale: { value: scale },
    uHead: { value: 1 },
    uTail: { value: 0 },
    uCore: { value: core },
  }
  return new ShaderMaterial({
    name,
    uniforms,
    side: stream ? DoubleSide : FrontSide,
    defines: stream ? { STREAM: '' } : {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      uniform float uGain;
      uniform float uFlow;
      uniform float uScale;
      uniform float uHead;
      uniform float uTail;
      uniform float uCore;
      varying vec2 vUv;
      ${NOISE}
      ${BLACKBODY}
      void main() {
        #ifdef STREAM
          if (vUv.x > uHead || vUv.x < uTail) discard;
          vec2 p = vec2(vUv.y * 2.0, vUv.x * uScale - uTime * uFlow);
          float edge = 0.0;
        #else
          vec2 p = vUv * uScale + vec2(0.0, uTime * uFlow);
          float edge = length(vUv - 0.5) * 2.0;
        #endif
        float n = fbm(p + fbm(p * 0.7 + uTime * 0.1));
        float kelvin = heatToKelvin(uHeat) * (0.88 + 0.22 * n) * (1.0 - uCore * edge * edge * 0.35);
        gl_FragColor = vec4(blackbody(kelvin) * uGain, 1.0);
      }
    `,
  }) as MoltenMaterial
}
