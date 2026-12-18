// Check the device before downloading the 3D engine.
export function webglAvailable() {
  // The table requires WebGL 2. Software rasterisers can block the opening turn for seconds.
  let gl;
  try {
    gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return !/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(gpu);
  } catch { return false; }
  finally { try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} }
}
