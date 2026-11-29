// Field morph. position.xy = this point's texel in the shape textures.
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uMix;
uniform float uTime;
uniform float uMotion;      // 1 normally, 0 for reduced motion / stills: no curl, no drift
uniform vec3 uCursor;       // xy: cursor on the z=0 plane (group space); z: disturbance strength 0..1
uniform float uCursorRadius;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uPixelRatio;
uniform float uDotScale;    // < 1 when the group is shrunk for narrow screens
uniform vec2 uEmphasis;     // x: from-shape, y: to-shape; 1 = hero shape (brighter, larger dots)
// Search hits: the anchors to light, as positions in the search shape. At most 8; uHitCount = 0 skips all of it.
uniform vec3 uHits[8];
uniform float uHitScores[8]; // 0.5..1, the best hit is 1
uniform int uHitCount;
uniform vec2 uHitShape;     // x: from-shape, y: to-shape; 1 = that side is the search shape the hits live in

varying vec4 vColor;
varying float vSize;

const float PI = 3.14159265;
// Sweeping front: a point's morph starts at FRONT * (its x across the box) plus a little jitter and lasts
// SPAN of uMix, so at any blend only a narrow band is in flight; the rest sits crisp at source or target.
// The jitter is hashed from the source dot, so a stack of points leaves together and travels as one crisp dot
// (it only splits where its points head for different target dots) instead of smearing into haze.
const float FRONT = 0.8;
const float JITTER = 0.06;
const float SPAN = 1.0 - FRONT - JITTER;

// Divergence-free swirl: curl of an analytic sine potential (two octaves). One evaluation per vertex.
vec3 curl(vec3 p) {
  vec3 q = p * 1.7 + vec3(1.3, 2.9, 0.7);
  vec3 c1 = cos(p.yzx + p.zxy * 0.5);
  vec3 c2 = cos(q.yzx + q.zxy * 0.5) * 0.5;
  // A = sin(p.yzx + 0.5 p.zxy) ⇒ ∇×A, written out per component (same for the 1.7× octave).
  vec3 g1 = vec3(c1.z * 0.5 - c1.y, c1.x * 0.5 - c1.z, c1.y * 0.5 - c1.x);
  vec3 g2 = vec3(c2.z * 0.5 - c2.y, c2.x * 0.5 - c2.z, c2.y * 0.5 - c2.x) * 1.7;
  return g1 + g2;
}

// Look (tint / alpha / size) is hashed from a position, so points stacked on one dot agree.
// pcg3d integer hash of the position snapped to 1/256 world units. Float hashes (sin-dot, Hoskins) formed
// visible worm patterns on the regular dot lattices; this one doesn't.
float hash(vec3 p) {
  uvec3 v = uvec3(ivec3(floor(p * 256.0 + 0.5)) + 65536);
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x >> 8u) / 16777216.0;
}

// Points within HIT_R of a hit anchor (its own point and the knot stacked on it) are lit, by that hit's strength.
const float HIT_R = 0.16;
float lit(vec3 p) {
  float h = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uHitCount) break;
    if (distance(p, uHits[i]) < HIT_R) h = max(h, uHitScores[i]);
  }
  return h;
}

void main() {
  vec2 uv = position.xy;
  vec3 a = texture2D(uFrom, uv).xyz;
  vec3 b = texture2D(uTo, uv).xyz;
  float ha = hash(a);
  float hb = hash(b);

  float key = clamp(((a.x + b.x) * 0.5 + 8.0) / 16.0, 0.0, 1.0);
  float delay = key * FRONT + fract(ha * 3.17) * JITTER;
  float m = smoothstep(0.0, 1.0, clamp((uMix - delay) / SPAN, 0.0, 1.0));
  vec3 p = mix(a, b, m);

  // Low, coherent swirl only while in flight, so moving dots travel in streams; ≤ 0.02 drift at rest.
  float swirl = (sin(PI * m) * 0.16 + 0.007) * uMotion; // |curl| ≤ ~2.8
  p += curl(p * 0.32 + vec3(0.0, 0.0, uTime * 0.04)) * swirl;

  // Cursor repulsion on the xy plane with smooth falloff.
  vec2 d = p.xy - uCursor.xy;
  float dist = length(d) + 1e-4;
  float f = 1.0 - smoothstep(0.0, uCursorRadius, dist);
  f *= f * uCursor.z;
  p.xy += d / dist * f * 0.55;
  p.z += f * 0.35;

  // Crossfade the source and target looks so nothing pops mid-flight; the tinted share stays ~12% throughout.
  float tint = mix(step(0.88, ha), step(0.88, hb), m);
  float emph = mix(uEmphasis.x, uEmphasis.y, m);
  float alpha = mix(mix(0.55, 0.85, fract(ha * 7.31)), mix(0.55, 0.85, fract(hb * 7.31)), m);
  float size = mix(mix(1.4, 2.2, fract(ha * 13.7)), mix(1.4, 2.2, fract(hb * 13.7)), m);
  alpha = mix(alpha, 0.88, emph);
  size = mix(size, 2.0 + 0.2 * fract((m < 0.5 ? ha : hb) * 13.7), emph);

  // A hit takes the accent tint and a little more alpha; its size stays inside the clamp below.
  float hit = 0.0;
  if (uHitCount > 0) hit = mix(uHitShape.x > 0.5 ? lit(a) : 0.0, uHitShape.y > 0.5 ? lit(b) : 0.0, m);
  alpha = min(1.0, alpha + 0.15 * hit);
  vColor = vec4(mix(uInk, uAccent, clamp(max(max(tint, hit), f * 2.5), 0.0, 1.0)), alpha);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vSize = clamp(size * uDotScale, 1.4, 2.2) * uPixelRatio; // never below 1.4 or above 2.2 CSS px
  gl_PointSize = vSize + 1.0; // +1px of room for the edge anti-aliasing
}
