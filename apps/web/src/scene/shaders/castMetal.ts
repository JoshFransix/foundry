import { type IUniform, MeshStandardMaterial } from 'three'
import { BLACKBODY, NOISE, VORONOI } from './chunks'

export interface CastMetalUniforms {
  uTime: IUniform<number>
  uHeat: IUniform<number>
  uCrack: IUniform<number>
}

export type CastMetalMaterial = MeshStandardMaterial & { userData: { uniforms: CastMetalUniforms } }

/**
 * Bronze that starts as liquid metal and cools into itself: a dark crust spreads over the glow as
 * heat drops, and a failed cast splits along Voronoi cells that flare and then go dark.
 */
export function createCastMetal(): CastMetalMaterial {
  const material = new MeshStandardMaterial({
    name: 'M_Bronze_Cast',
    color: '#b07a45',
    roughness: 0.34,
    metalness: 0.85,
  }) as CastMetalMaterial
  const uniforms: CastMetalUniforms = {
    uTime: { value: 0 },
    uHeat: { value: 1 },
    uCrack: { value: 0 },
  }
  material.userData.uniforms = uniforms

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCastPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCastPos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uHeat;
        uniform float uCrack;
        varying vec3 vCastPos;
        ${NOISE}
        ${VORONOI}
        ${BLACKBODY}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 castUv = vCastPos.xz * 26.0 + vCastPos.y * 9.0;
        float castNoise = fbm(castUv + uTime * 0.04);
        float crust = smoothstep(castNoise - 0.12, castNoise + 0.12, 1.15 - uHeat * 1.2);
        // Seams widen as the crack opens; at zero they have no width at all.
        float crackEdge = step(0.001, uCrack)
          * (1.0 - smoothstep(0.0, 0.002 + 0.07 * uCrack, voronoiEdge(vCastPos.xz * 9.0)));
        diffuseColor.rgb *= mix(0.22, 1.0, crust) * (1.0 - 0.25 * uCrack) * (1.0 - 0.85 * crackEdge);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float castKelvin = heatToKelvin(uHeat) * mix(1.0, 0.86, crust);
        totalEmissiveRadiance += blackbody(castKelvin) * (1.0 - crust * 0.92) * 2.2;
        totalEmissiveRadiance += blackbody(mix(1000.0, 1450.0, uHeat)) * crackEdge * uHeat * 3.0;`,
      )
  }
  return material
}
