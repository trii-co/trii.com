(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Growth chart: cumulative registered users per month, April 2020 to November 2026.
  var REGISTERED = [4,6,13,192,361,896,1163,1446,1730,2375,3963,14567,22681,26151,28709,31443,35573,40159,47697,54501,61248,72664,81035,108682,121182,134202,144408,155981,167420,176760,183460,189693,193719,199892,205447,213028,219819,225756,231751,239502,250617,258881,265238,273173,280422,291573,300233,310457,321875,335592,380365,395478,417707,434608,450411,468365,490212,519266,540407,558906,578132,595149,610848,627485,643014,659275,673913,687322,701278,727579,744010,758246,771800,785835,801185,814475,830202,842857,855230,860971];
  // Index of each January in REGISTERED
  var YEAR_TICKS = [[9, '2021'], [21, '2022'], [33, '2023'], [45, '2024'], [57, '2025'], [69, '2026']];

  function drawChart(chart) {
    var W = 1000, H = 320, MAX = 1000000, n = REGISTERED.length;
    var points = REGISTERED.map(function (v, i) {
      return ((i / (n - 1)) * W).toFixed(1) + ',' + (H - (v / MAX) * H).toFixed(1);
    });
    var line = 'M' + points.join(' L');
    chart.querySelector('.chart-line').setAttribute('d', line);
    chart.querySelector('.chart-area').setAttribute('d', line + ' L' + W + ',' + H + ' L0,' + H + ' Z');
    // The chart box is H px tall, so viewBox units map 1:1 to pixels vertically
    chart.querySelector('.chart-dot').style.top = (H - (REGISTERED[n - 1] / MAX) * H - 6) + 'px';
    chart.querySelector('.chart-x').innerHTML = YEAR_TICKS.map(function (t) {
      return '<span style="left:' + (t[0] / (n - 1)) * 100 + '%">' + t[1] + '</span>';
    }).join('');
  }

  // CSAT: numbers and bars count up from zero
  function setCsat(card, progress) {
    card.querySelectorAll('.csat-row').forEach(function (row) {
      var score = parseFloat(row.dataset.score);
      var shown = score * progress;
      // Decimal scores keep one decimal, written with a comma as in Spanish
      row.querySelector('.csat-value').textContent = score % 1 ? shown.toFixed(1).replace('.', ',') : String(Math.round(shown));
      row.querySelector('.csat-fill').style.setProperty('--w', shown + '%');
    });
  }

  function countCsat(card) {
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / 1400);
      setCsat(card, 1 - Math.pow(1 - t, 3));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var chart = document.querySelector('.chart');
  var csat = document.querySelector('.csat');
  drawChart(chart);

  var revealed = document.querySelectorAll('[data-reveal]');
  if (reduceMotion || typeof IntersectionObserver === 'undefined') {
    revealed.forEach(function (el) { el.classList.add('is-in'); });
    setCsat(csat, 1);
  } else {
    setCsat(csat, 0);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        entry.target.classList.add('is-in');
        if (entry.target === csat) countCsat(csat);
      });
    }, { threshold: 0.35 });
    revealed.forEach(function (el) { observer.observe(el); });
  }

  // triipro country menu
  var toggle = document.querySelector('.triipro-btn');
  var pop = document.getElementById('triipro-pop');

  function setOpen(open) {
    pop.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', function () { setOpen(pop.hidden); });
  pop.querySelector('.triipro-close').addEventListener('click', function () {
    setOpen(false);
    toggle.focus();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !pop.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', function (event) {
    if (!pop.hidden && !toggle.parentNode.contains(event.target)) setOpen(false);
  });
})();
