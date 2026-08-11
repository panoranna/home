// ============================================================
// 1. GREETING — repeated vertically, time-of-day aware
// ============================================================
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// Fixed row count for now. A later pass could compute this from
// window.innerHeight / row line-height so it always exactly fills
// the viewport regardless of aspect ratio (phones, ultrawide, etc).
const GREETING_ROWS = 6;

function renderGreeting() {
  const stack = document.getElementById('greetingStack');
  const text = getGreeting();
  stack.innerHTML = '';
  for (let i = 0; i < GREETING_ROWS; i++) {
    const row = document.createElement('p');
    row.className = 'greeting-row';
    row.textContent = text;
    stack.appendChild(row);
  }
}
renderGreeting();

// ============================================================
// 2. ONE-TIME AUTO-SCROLL — first scroll intent on the greeting
//    section snaps straight to the intro section, then gets out
//    of the way for normal scrolling.
// ============================================================
(function setupAutoScroll() {
  const intro = document.getElementById('intro');
  let hasSnapped = false;

  function snapToIntro() {
    hasSnapped = true;
    intro.scrollIntoView({ behavior: 'smooth' });
  }

  function inGreetingZone() {
    return window.scrollY < window.innerHeight * 0.9;
  }

  window.addEventListener('wheel', (e) => {
    if (hasSnapped) return;
    if (!inGreetingZone()) { hasSnapped = true; return; }
    if (e.deltaY > 0) {
      e.preventDefault();
      snapToIntro();
    }
  }, { passive: false });

  let touchStartY = null;
  window.addEventListener('touchstart', (e) => {
    if (hasSnapped) return;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (hasSnapped || touchStartY === null) return;
    if (!inGreetingZone()) { hasSnapped = true; return; }
    const delta = touchStartY - e.touches[0].clientY;
    if (delta > 10) {
      e.preventDefault();
      snapToIntro();
    }
  }, { passive: false });
})();

// ============================================================
// 3. OSCILLOSCOPE — live animated trace on <canvas>, drawn as a
//    continuously scrolling signal rather than a fixed path.
// ============================================================
(function setupScope() {
  const canvas = document.getElementById('scopeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width, height, dpr;
  let points = [];
  let value = 0.5; // normalized 0..1, current signal level

  function resize() {
    dpr = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const spacing = 4; // px between points
    const count = Math.ceil(width / spacing) + 2;
    points = new Array(count).fill(height / 2);
  }

  function step() {
    // slow sine drift + small random walk, clamped so it stays on-canvas
    const t = performance.now() / 4000;
    const target = 0.5 + Math.sin(t) * 0.28;
    value += (target - value) * 0.02 + (Math.random() - 0.5) * 0.03;
    value = Math.min(0.92, Math.max(0.08, value));
    points.push(height - value * height);
    points.shift();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    const spacing = width / (points.length - 1);
    points.forEach((y, i) => {
      const x = i * spacing;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#5FE3DB';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(95, 227, 219, 0.75)';
    ctx.shadowBlur = 8;
    ctx.stroke();
  }

  function loop() {
    step();
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();

  if (reduceMotion) {
    // Draw a single static frame instead of a continuous animation.
    for (let i = 0; i < points.length; i++) step();
    draw();
  } else {
    loop();
  }
})();
