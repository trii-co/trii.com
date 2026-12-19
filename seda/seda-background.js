/* Mounts the Seda wave (js/seda-wave.js) on the fixed background behind every page. */
(function () {
  var container = document.getElementById('seda-background');
  if (!container || !window.SedaWave) {
    return;
  }
  // Keep the zero-cost CSS gradient for visitors on Data Saver / Lite mode.
  var connection = navigator.connection;
  if (connection && connection.saveData) {
    return;
  }

  function start() {
    // A soft full-page background does not need retina resolution or 60-120fps;
    // capping scale, total pixels, and frame rate keeps it light on laptops and mobile.
    window.SedaWave.mount(container, {
      maxPixelRatio: 0.75,
      maxPixels: 750000,
      maxFps: 30,
    });
    container.classList.add('seda-mounted');
  }

  // Defer WebGL setup until after load/idle so shader compilation stays off the LCP path.
  function schedule() {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(start, { timeout: 1500 });
    } else {
      setTimeout(start, 150);
    }
  }

  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
  }
})();
