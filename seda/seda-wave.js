/*
 * Seda wave by trii: an animated satin fold in trii greens on charcoal.
 * No dependencies. Works on any website with WebGL; falls back to a CSS
 * gradient without it, and holds a still frame for reduced-motion users.
 *
 * Usage:
 *   <div id="hero" style="position:relative; min-height:100vh"></div>
 *   <script src="seda-wave.js" defer></script>
 *   <script>
 *     // Deferred scripts run before DOMContentLoaded, inline ones before them.
 *     document.addEventListener("DOMContentLoaded", () => {
 *       const stop = SedaWave.mount(document.getElementById("hero"))
 *     })
 *   </script>
 *
 * Or as a module: import { mount } from "./seda-wave.js" after replacing the
 * last line with `export const mount = SedaWave.mount`.
 *
 * Brand colors used: charcoal #191919, trii green #02FB7E, deep greens
 * #002612, #024C25, #03974A, and the app's wave green #134A30.
 */
(function (global) {
  var VERTEX = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

  var FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;

const vec3 CHARCOAL = vec3(0.098);                // neutral-900 #191919
const vec3 G900 = vec3(0.000, 0.149, 0.071);      // primary-900 #002612
const vec3 G700 = vec3(0.012, 0.592, 0.290);      // primary-700 #03974a
const vec3 G500 = vec3(0.008, 0.984, 0.494);      // primary-500 #02fb7e
const vec3 DEEP = vec3(0.075, 0.290, 0.190);      // app wave green #134a30

const vec3 BACK_DEEP = G900 * 0.9;
const vec3 BACK_LIT = DEEP * 0.85;
const vec3 FRONT_DEEP = G900 * 1.1;
const vec3 FRONT_LIT = vec3(0.0435, 0.3685, 0.20375); // mix(DEEP, G800, 0.6) * 1.25
const vec3 LIGHT_DIR = vec3(-0.43554053, 0.72590088, 0.53232731); // normalize(-0.45, 0.75, 0.55)

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Satin cloth shading using exact analytical derivatives of the fold height field.
vec3 cloth(vec2 q, float t, vec3 deep, vec3 lit) {
  float a1 = q.x * 1.6 + t * 0.23;
  float a2 = q.x * 3.1 - t * 0.31;
  float w = q.y * 7.0 + 1.4 * sin(a1) + 0.6 * sin(a2);
  float b = q.x * 2.4 + q.y * 3.0 + t * 0.15;
  float decay = exp(-q.y * 1.2);
  float sw = sin(w);
  float cw = cos(w);
  float cb = cos(b);
  float dwDx = 2.24 * cos(a1) + 1.86 * cos(a2);
  float hx = 0.5 * decay * cw * dwDx + 0.36 * cb;
  float hy = decay * (3.5 * cw - 0.6 * sw) + 0.45 * cb;
  vec3 n = normalize(vec3(-hx * 0.34, -hy * 0.34, 1.0));
  float ndotl = dot(n, LIGHT_DIR);
  float diff = clamp(ndotl, 0.0, 1.0);
  // dot(reflect(-L, n), (0, 0, 1)) == 2 * dot(n, L) * n.z - L.z
  float rz = max(2.0 * ndotl * n.z - LIGHT_DIR.z, 0.0);
  float r2 = rz * rz;
  float r4 = r2 * r2;
  float r8 = r4 * r4;
  float spec = r8 * r8 * r4 * r2;
  return mix(deep, lit, diff * diff) + G500 * spec * 0.32;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float t = u_time;
  vec2 m = u_mouse - 0.5;
  float x = p.x + m.x * 0.04;
  vec3 col = CHARCOAL;

  // Back sheet: a quieter fold behind the main one adds depth.
  float crestB = 0.36 - 0.26 * x + 0.05 * sin(x * 1.7 - t * 0.12 + 2.0) + m.y * 0.02;
  float dB = crestB - p.y;
  if (dB > 0.0) {
    float inB = smoothstep(0.0, 0.004, dB);
    vec3 backC = cloth(vec2(x * 0.8 + 3.0, dB), t * 0.8, BACK_DEEP, BACK_LIT);
    col = mix(col, backC, inB * (0.25 + 0.55 * exp(-dB * 3.0)));
  }
  col += G700 * exp(-abs(dB) * 160.0) * 0.12;

  // Front fold.
  float crest = 0.16 - 0.32 * x + 0.07 * sin(x * 2.1 + t * 0.21) + 0.035 * sin(x * 4.3 - t * 0.17 + 1.3) + m.y * 0.04;
  float d = crest - p.y;
  if (d > 0.0) {
    float inF = smoothstep(0.0, 0.003, d);
    vec3 frontC = cloth(vec2(x, d), t, FRONT_DEEP, FRONT_LIT);
    frontC += G500 * exp(-d * 16.0) * 0.10;
    col = mix(col, frontC, inF * (0.3 + 0.7 * exp(-d * 1.9)));
    col += G700 * (1.0 - inF) * 0.10;
  } else {
    // Light spilling over the crest above the fold.
    col += G700 * exp(d * 8.0) * 0.10;
  }

  // Thin rim of trii green along the front crest.
  col += G500 * exp(-abs(d) * 110.0) * (0.45 + 0.35 * sin(x * 2.6 + t * 0.35));

  col *= 1.0 - 0.22 * length(p * vec2(0.55, 0.9));
  // Dark green gradients band on 8-bit screens; a little noise hides it.
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`

  var FALLBACK =
    "linear-gradient(160deg, transparent 0%, transparent 38%, rgba(2,251,126,0.35) 39%, #0d4a2c 40%, #082e1c 70%, #0b2a1c 100%), #191919"

  function compile(gl, type, source) {
    var shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      var info = gl.getShaderInfoLog(shader) || "Shader compile failed"
      gl.deleteShader(shader)
      throw new Error(info)
    }
    return shader
  }

  /**
   * Fills `container` with the wave and returns a function that removes it.
   * The container should have a size; content above the wave needs
   * `position: relative` and a z-index of 1 or more.
   * options.interactive (default true): the fold leans toward the pointer.
   * options.speed (default 1): animation speed multiplier.
   * options.maxPixelRatio (default 1.5): caps render resolution for speed.
   * options.maxPixels (default 900000): caps total shaded pixels (0 to disable).
   * options.maxFps (default 30): caps animation frame rate (0 for uncapped).
   */
  function mount(container, options) {
    options = options || {}
    var interactive = options.interactive !== false
    var speed = options.speed == null ? 1 : options.speed
    var maxPixelRatio = options.maxPixelRatio || 1.5
    var maxPixels = options.maxPixels == null ? 900000 : options.maxPixels
    var maxFps = options.maxFps == null ? 30 : options.maxFps
    var frameInterval = maxFps > 0 ? 1000 / maxFps : 0

    var layer = document.createElement("div")
    layer.setAttribute("aria-hidden", "true")
    layer.style.cssText =
      "position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;background:" +
      FALLBACK
    var canvas = document.createElement("canvas")
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"
    layer.appendChild(canvas)

    var computedPosition = getComputedStyle(container).position
    if (computedPosition === "static") {
      container.style.position = "relative"
    }
    var isFixed = computedPosition === "fixed"
    container.prepend(layer)

    var gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    })
    if (!gl) {
      canvas.remove()
      return function () { layer.remove() }
    }

    var program = null
    var buffer = null
    var uRes = null
    var uTime = null
    var uMouse = null

    function initGL() {
      var vs = null
      var fs = null
      try {
        vs = compile(gl, gl.VERTEX_SHADER, VERTEX)
        fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
        program = gl.createProgram()
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)
        gl.deleteShader(vs)
        gl.deleteShader(fs)
        vs = null
        fs = null
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || "Program link failed")
        }
        gl.useProgram(program)

        buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        var position = gl.getAttribLocation(program, "a_pos")
        gl.enableVertexAttribArray(position)
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

        uRes = gl.getUniformLocation(program, "u_res")
        uTime = gl.getUniformLocation(program, "u_time")
        uMouse = gl.getUniformLocation(program, "u_mouse")
        return true
      } catch (_err) {
        if (vs) gl.deleteShader(vs)
        if (fs) gl.deleteShader(fs)
        if (program) gl.deleteProgram(program)
        if (buffer) gl.deleteBuffer(buffer)
        program = null
        buffer = null
        return false
      }
    }

    if (!initGL()) {
      canvas.remove()
      return function () { layer.remove() }
    }

    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    var reducedMotion = motionQuery.matches
    var target = [0.5, 0.5]
    var mouse = [0.5, 0.5]
    var rectLeft = 0
    var rectTop = 0
    var cssWidth = 0
    var cssHeight = 0
    var bufWidth = 0
    var bufHeight = 0
    var rectDirty = false
    var inView = true
    var contextLost = false
    var destroyed = false
    var pointerListening = false
    var scrollListening = false

    function updateSize() {
      var rect = container.getBoundingClientRect()
      rectLeft = rect.left
      rectTop = rect.top
      cssWidth = rect.width
      cssHeight = rect.height
      rectDirty = false
      if (!cssWidth || !cssHeight) {
        bufWidth = 0
        bufHeight = 0
        return false
      }
      var dpr = Math.min(maxPixelRatio, window.devicePixelRatio || 1)
      if (maxPixels > 0) {
        var area = cssWidth * cssHeight
        if (area * dpr * dpr > maxPixels) {
          dpr = Math.sqrt(maxPixels / area)
        }
      }
      var width = Math.max(1, Math.round(cssWidth * dpr))
      var height = Math.max(1, Math.round(cssHeight * dpr))
      var resized = canvas.width !== width || canvas.height !== height
      if (resized) {
        canvas.width = width
        canvas.height = height
      }
      bufWidth = width
      bufHeight = height
      if (!contextLost) {
        gl.viewport(0, 0, width, height)
        gl.uniform2f(uRes, width, height)
      }
      return resized
    }

    function onScroll() {
      rectDirty = true
    }

    function onPointerMove(event) {
      if (event.pointerType === "touch") return
      if (rectDirty) {
        var rect = container.getBoundingClientRect()
        rectLeft = rect.left
        rectTop = rect.top
        cssWidth = rect.width
        cssHeight = rect.height
        rectDirty = false
      }
      if (!cssWidth || !cssHeight) return
      target[0] = (event.clientX - rectLeft) / cssWidth
      target[1] = 1 - (event.clientY - rectTop) / cssHeight
    }

    function syncPointerListeners() {
      var wantPointer = interactive && !reducedMotion && !destroyed && !contextLost
      if (wantPointer && !pointerListening) {
        window.addEventListener("pointermove", onPointerMove, { passive: true })
        pointerListening = true
      } else if (!wantPointer && pointerListening) {
        window.removeEventListener("pointermove", onPointerMove)
        pointerListening = false
      }
      var wantScroll = wantPointer && !isFixed
      if (wantScroll && !scrollListening) {
        window.addEventListener("scroll", onScroll, { passive: true })
        scrollListening = true
      } else if (!wantScroll && scrollListening) {
        window.removeEventListener("scroll", onScroll)
        scrollListening = false
      }
    }

    var start = performance.now() - 8000
    var frame = 0
    var lastDraw = 0

    function shouldAnimate() {
      return !destroyed && !contextLost && !reducedMotion && !document.hidden && inView
    }

    function renderFrame(now) {
      if (!bufWidth || !bufHeight || contextLost) return
      var dt = lastDraw ? Math.min(0.1, (now - lastDraw) / 1000) : 1 / 60
      lastDraw = now
      var alpha = 1 - Math.exp(-dt * 2.4)
      mouse[0] += (target[0] - mouse[0]) * alpha
      mouse[1] += (target[1] - mouse[1]) * alpha
      gl.uniform1f(uTime, reducedMotion ? 8 : ((now - start) / 1000) * speed)
      gl.uniform2f(uMouse, mouse[0], mouse[1])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    function tick(now) {
      frame = 0
      if (!shouldAnimate()) return
      if (!lastDraw || now - lastDraw >= frameInterval - 1) {
        renderFrame(now)
      }
      frame = requestAnimationFrame(tick)
    }

    function syncRunning() {
      syncPointerListeners()
      if (shouldAnimate()) {
        if (!frame) frame = requestAnimationFrame(tick)
      } else {
        if (frame) {
          cancelAnimationFrame(frame)
          frame = 0
        }
        lastDraw = 0
        if (reducedMotion && !destroyed && !contextLost && inView) {
          renderFrame(performance.now())
        }
      }
    }

    function onResize() {
      var resized = updateSize()
      if ((resized || reducedMotion) && !destroyed && !contextLost && inView) {
        renderFrame(performance.now())
      }
    }

    var resizeObserver = null
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(onResize)
      resizeObserver.observe(container)
    } else {
      window.addEventListener("resize", onResize, { passive: true })
    }

    var intersectionObserver = null
    if (typeof IntersectionObserver === "function") {
      intersectionObserver = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting
        syncRunning()
      })
      intersectionObserver.observe(container)
    }

    function onVisibilityChange() {
      syncRunning()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)

    function onMotionChange(event) {
      reducedMotion = event.matches
      syncRunning()
    }
    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", onMotionChange)
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(onMotionChange)
    }

    function onContextLost(event) {
      event.preventDefault()
      contextLost = true
      canvas.style.display = "none"
      syncRunning()
    }
    function onContextRestored() {
      if (destroyed) return
      if (initGL()) {
        contextLost = false
        canvas.style.display = "block"
        updateSize()
        syncRunning()
      }
    }
    canvas.addEventListener("webglcontextlost", onContextLost)
    canvas.addEventListener("webglcontextrestored", onContextRestored)

    updateSize()
    syncRunning()

    return function destroy() {
      destroyed = true
      if (frame) cancelAnimationFrame(frame)
      syncPointerListeners()
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener("resize", onResize)
      }
      if (intersectionObserver) intersectionObserver.disconnect()
      document.removeEventListener("visibilitychange", onVisibilityChange)
      if (typeof motionQuery.removeEventListener === "function") {
        motionQuery.removeEventListener("change", onMotionChange)
      } else if (typeof motionQuery.removeListener === "function") {
        motionQuery.removeListener(onMotionChange)
      }
      canvas.removeEventListener("webglcontextlost", onContextLost)
      canvas.removeEventListener("webglcontextrestored", onContextRestored)
      if (!contextLost) {
        if (program) gl.deleteProgram(program)
        if (buffer) gl.deleteBuffer(buffer)
      }
      layer.remove()
    }
  }

  global.SedaWave = { mount: mount }
})(window)
