// Crisp, slightly softened square dots: rounded-box SDF in device pixels, ~0.5px AA. No glow, no bokeh.
varying vec4 vColor;
varying float vSize;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * (vSize + 1.0); // device px from the sprite centre
  float h = vSize * 0.5;
  float rad = vSize * 0.3;
  vec2 q = abs(p) - vec2(h - rad);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float a = vColor.a * clamp(0.5 - d, 0.0, 1.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor.rgb, a);
  #include <colorspace_fragment>
}
