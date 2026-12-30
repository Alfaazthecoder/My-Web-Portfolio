// Sunlight through a window, falling across a marble wall. The shadow in the
// light comes from one of the photo cut-outs. Worked out for every pixel on the
// graphics card, and only when the page has scrolled.
precision highp float;

uniform vec2 uSize;         // canvas size in pixels
uniform float uScroll;      // 0 at the top of the wall, 1 at the bottom
uniform float uHasShadow;   // 1 when there is a cut-out to use
uniform float uShadowShape; // the cut-out's width divided by its height
uniform sampler2D uShadow;

const vec3 WALL = vec3(0.835, 0.824, 0.796);
const vec3 SUN  = vec3(0.984, 0.953, 0.882);

float random(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// 1 between "from" and "to", with soft edges.
float strip(float x, float from, float to, float soft) {
  return smoothstep(from - soft, from + soft, x) * (1.0 - smoothstep(to - soft, to + soft, x));
}

void main() {
  vec2 p = gl_FragCoord.xy / uSize.y;       // y runs 0 to 1, x keeps its shape
  float width = uSize.x / uSize.y;

  // The sun moves as you scroll, so the light slides and leans over.
  float lean = 0.55 - uScroll * 0.3;
  vec2 w = vec2(p.x - width * 0.5 + (p.y - 0.5) * lean, p.y - 0.5);
  w.x += (uScroll - 0.5) * 0.35;
  w /= max(0.62, min(1.0, width * 0.8));

  // Two columns and three rows of glass. The edge gets softer further down.
  float soft = 0.012 + (0.5 - w.y) * 0.022;
  float panes = strip(w.x, -0.52, -0.02, soft) + strip(w.x, 0.02, 0.52, soft);
  panes *= strip(w.y, -0.44, -0.16, soft) + strip(w.y, -0.12, 0.16, soft) + strip(w.y, 0.20, 0.48, soft);

  // Look the cut-out up four times, slightly apart, to blur its shadow.
  float shade = 0.0;
  if (uHasShadow > 0.5) {
    vec2 s = vec2((w.x - 0.06) / uShadowShape / 1.05 + 0.5, 0.5 - w.y / 1.05);
    for (int i = 0; i < 4; i++) {
      vec2 at = s + (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) - 0.5) * 0.012;
      vec2 inside = step(vec2(0.0), at) * step(at, vec2(1.0));
      shade += texture2D(uShadow, at, 1.5).a * inside.x * inside.y * 0.25;
    }
  }

  float light = panes * (1.0 - shade * 0.8);
  float corner = 1.0 - 0.10 * length(vec2(p.x / width - 0.5, p.y - 0.5));
  vec3 colour = mix(WALL * corner, SUN, light * 0.9);
  colour += (random(gl_FragCoord.xy) - 0.5) * 0.012;   // a little grain stops banding
  gl_FragColor = vec4(colour, 1.0);
}
