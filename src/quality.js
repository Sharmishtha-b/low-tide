// Without graphics acceleration the processor has to draw everything, so use a much lighter pool.
function software() {
  const c = document.createElement("canvas"), gl = c.getContext("webgl2");
  if (!gl) return true;
  const info = gl.getExtension("WEBGL_debug_renderer_info"), name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /basic render|swiftshader|llvmpipe|software/i.test(name);
}
export const LITE = software() || new URLSearchParams(location.search).has("lite");
// How many pixels to draw. The text is separate and always stays sharp.
export const PIXELS = LITE ? 260_000 : 1_700_000;
