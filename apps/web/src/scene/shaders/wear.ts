import type { MeshStandardMaterial } from 'three'
import { NOISE } from './chunks'

const WORN = 'vec3(0.6, 0.54, 0.47)'

/**
 * Bare metal where the surface curves tightly: bevels, rims, bands, rivet heads.
 * Curvature is how fast the normal turns per unit of surface, so it holds at any distance.
 */
export function addEdgeWear(material: MeshStandardMaterial, amount = 1): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWearPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 wearPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wearPos = instanceMatrix * wearPos;
        #endif
        vWearPos = (modelMatrix * wearPos).xyz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWearPos;\n${NOISE}`)
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        float curvature = length(fwidth(normal)) / max(length(fwidth(vViewPosition)), 1e-5);
        vec3 wp = vWearPos * 22.0;
        float patches = 0.5 * (valueNoise(wp.xy) + valueNoise(wp.zy + 17.0));
        float wear = smoothstep(10.0, 40.0, curvature) * smoothstep(0.3, 0.7, patches) * ${amount.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, ${WORN}, wear * 0.6);
        roughnessFactor = mix(roughnessFactor, 0.26, wear);
        metalnessFactor = mix(metalnessFactor, 0.9, wear);`,
      )
  }
  return material
}
