/** Runs shaders/window.frag on a rectangle with WebGL. */
const CORNERS = `
  attribute vec2 corner;
  void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;
function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "Shader did not compile");
    }
    return shader;
}
/** Shrink the cut-out to 256 x 256, a size that lets the graphics card blur it. */
async function loadShadow(gl, address) {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    const small = document.createElement("canvas");
    small.width = small.height = 256;
    small.getContext("2d").drawImage(picture, 0, 0, 256, 256);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return picture.naturalWidth / picture.naturalHeight;
}
/** Returns a function that draws the light for a scroll position from 0 to 1. */
export async function createLight(canvas) {
    const gl = canvas.getContext("webgl");
    if (!gl)
        throw new Error("WebGL is not available");
    const response = await fetch("shaders/window.frag");
    if (!response.ok)
        throw new Error("Could not load the light shader");
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, CORNERS));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, await response.text()));
    gl.linkProgram(program);
    gl.useProgram(program);
    // Four corners that cover the whole canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const place = (name) => gl.getUniformLocation(program, name);
    if (canvas.dataset.shadow) {
        try {
            gl.uniform1f(place("uShadowShape"), await loadShadow(gl, canvas.dataset.shadow));
            gl.uniform1f(place("uHasShadow"), 1);
        }
        catch { /* the window light looks fine without a shadow */ }
    }
    const size = place("uSize");
    const scrolled = place("uScroll");
    return (scroll) => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, canvas.width, canvas.height);
        gl.uniform1f(scrolled, scroll);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
}
