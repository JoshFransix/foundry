export const NOISE = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * valueNoise(p);
    p = p * 2.03 + 17.1;
    amp *= 0.5;
  }
  return sum;
}
`

/** Distance to the nearest cell edge; zero on the edge itself. */
export const VORONOI = /* glsl */ `
float voronoiEdge(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 nearest;
  vec2 nearestCell;
  float best = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 r = g + hash22(cell + g) - f;
      float d = dot(r, r);
      if (d < best) {
        best = d;
        nearest = r;
        nearestCell = g;
      }
    }
  }
  float edge = 8.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      vec2 g = nearestCell + vec2(float(x), float(y));
      vec2 r = g + hash22(cell + g) - f;
      if (dot(nearest - r, nearest - r) > 1e-5) {
        edge = min(edge, dot(0.5 * (nearest + r), normalize(r - nearest)));
      }
    }
  }
  return edge;
}
`

/**
 * Linear RGB of a black body at the given temperature, scaled by how much brighter it gets as it
 * heats (radiance climbs with roughly the fourth power of temperature).
 */
export const BLACKBODY = /* glsl */ `
vec3 blackbodyColor(float kelvin) {
  float t = kelvin / 100.0;
  vec3 c;
  c.r = t <= 66.0 ? 1.0 : 1.29293618 * pow(t - 60.0, -0.1332047592);
  c.g = t <= 66.0
    ? 0.39008157876 * log(t) - 0.63184144378
    : 1.12989086 * pow(t - 60.0, -0.0755148492);
  c.b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : 0.54320678911 * log(t - 10.0) - 1.19625408914);
  return pow(clamp(c, 0.0, 1.0), vec3(2.2));
}

vec3 blackbody(float kelvin) {
  float r = kelvin / 1400.0;
  return blackbodyColor(kelvin) * r * r * r * r;
}

// Bronze pours at about 1450 K; below 700 K it no longer glows to the eye.
float heatToKelvin(float heat) {
  return mix(650.0, 1500.0, heat);
}
`
