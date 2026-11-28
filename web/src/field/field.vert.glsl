// Field morph. position = (texel u, texel v, per-point random stagger).
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uMix;
uniform float uTime;
uniform vec3 uCursor;       // xy: cursor on the z=0 plane (group space); z: disturbance strength 0..1
uniform float uCursorRadius;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uPixelRatio;
uniform float uDotScale;    // < 1 when the group is shrunk for narrow screens, so dots stay apart
uniform vec3 uHits[8];
uniform float uHitScores[8];

varying vec4 vColor;
varying float vSize;

const float PI = 3.14159265;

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

// Look (tint / alpha / size) is hashed from the target position, so points stacked on one dot agree.
float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
  vec2 uv = position.xy;
  vec3 a = texture2D(uFrom, uv).xyz;
  vec3 b = texture2D(uTo, uv).xyz;

  // Per-point stagger: each point starts within the first 25% of the morph, so the change ripples through.
  float delay = position.z * 0.25;
  float m = smoothstep(0.0, 1.0, clamp((uMix - delay) / 0.75, 0.0, 1.0));
  vec3 p = mix(a, b, m);

  // In-flight swirl peaks mid-morph; a tiny drift (≤ 0.02) keeps resting shapes alive.
  float swirl = sin(PI * m) * 0.45 + 0.007; // |curl| ≤ ~2.8, so rest drift ≤ 0.02
  p += curl(p * 0.32 + vec3(0.0, 0.0, uTime * 0.04)) * swirl;

  // Cursor repulsion on the xy plane with smooth falloff.
  vec2 d = p.xy - uCursor.xy;
  float dist = length(d) + 1e-4;
  float f = 1.0 - smoothstep(0.0, uCursorRadius, dist);
  f *= f * uCursor.z;
  p.xy += d / dist * f * 0.55;
  p.z += f * 0.35;

  // Search hits (Task 7): points near a hit position brighten toward the accent and grow.
  float hit = 0.0;
  for (int i = 0; i < 8; i++) {
    hit = max(hit, uHitScores[i] * (1.0 - smoothstep(0.0, 0.3, distance(b, uHits[i]))));
  }

  float h = hash(m < 0.5 ? a : b);
  float tint = step(0.88, h);                           // ~12% of dots carry the chapter accent
  float lean = clamp(max(tint, f * 2.5) + hit, 0.0, 1.0);
  float alpha = mix(0.55, 0.85, fract(h * 7.31));
  vColor = vec4(mix(uInk, uAccent, lean), min(1.0, alpha + hit * 0.3));

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vSize = mix(1.4, 2.2, fract(h * 13.7)) * (1.0 + hit * 0.8) * uDotScale * uPixelRatio;
  gl_PointSize = vSize + 1.0; // +1px of room for the edge anti-aliasing
}
