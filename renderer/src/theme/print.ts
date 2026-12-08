// Printed-comic finish (Theme C recipe: "halftone in the compositor ... 1-2 px colour offset for a printed feel").
// A postprocessing Effect run in its OWN EffectPass (so inputBuffer = the finished, graded image):
//   1. colour misregistration: red plate shifted +x, blue plate shifted -x/-y (~1.5 px at 1080 wide)
//   2. halftone: ink dots on a 45 deg grid, size grows with darkness, only in shadows/mids
//   3. paper: highlights pulled toward paper #FFF4DC + fine static grain
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

const frag = /* glsl */ `
uniform float cell;      // halftone cell (px)
uniform float shift;     // misregistration (px)
uniform float dots;      // halftone strength 0..1
uniform float thresh;    // luma below which dots appear
uniform float grain;
uniform float paperK;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 px = texelSize;
  vec3 c = inputColor.rgb;
  c.r = texture2D(inputBuffer, uv + vec2(shift, 0.0) * px).r;
  c.b = texture2D(inputBuffer, uv - vec2(shift * 0.7, -shift * 0.5) * px).b;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec2 p = uv * resolution;
  vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / cell;
  float d = length(fract(q) - 0.5);
  float dark = clamp((thresh - l) / thresh, 0.0, 1.0);
  float r = 0.62 * sqrt(dark);
  float dotm = 1.0 - smoothstep(r - 0.07, r + 0.07, d);
  c = mix(c, c * 0.45 + vec3(0.07, 0.07, 0.07) * 0.3, dotm * dots * step(0.02, dark));
  c = mix(c, c * vec3(1.0, 0.957, 0.863), smoothstep(0.78, 1.0, l) * paperK);
  float n = fract(sin(dot(floor(p / 2.0), vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - 0.5) * grain;
  outputColor = vec4(c, inputColor.a);
}`;

export class PrintEffect extends Effect {
  constructor(o: { cell?: number; shift?: number; dots?: number; thresh?: number; grain?: number; paper?: number } = {}) {
    super("PrintEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["cell", new Uniform(o.cell ?? 9)], ["shift", new Uniform(o.shift ?? 1.5)], ["dots", new Uniform(o.dots ?? 0.55)],
        ["thresh", new Uniform(o.thresh ?? 0.42)], ["grain", new Uniform(o.grain ?? 0.025)], ["paperK", new Uniform(o.paper ?? 0.55)],
      ]),
    });
  }
  set(k: "cell" | "shift" | "dots" | "thresh" | "grain" | "paperK", v: number) { this.uniforms.get(k)!.value = v; }
}
