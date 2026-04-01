/**
 * CHRONO POSE — Scroll-Driven Animation Engine
 * Stack: GSAP 3 + ScrollTrigger + Lenis Smooth Scroll + Canvas frame rendering
 *
 * ⚠️  FRAME SETUP REQUIRED:
 *   1. Run: ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames,r_frame_rate,duration -of csv=p=0 "video salle de bain.mp4"
 *   2. Run: ffmpeg -i "video salle de bain.mp4" -vf "fps=12,scale=1920:-1" -c:v libwebp -quality 82 "frames/frame_%04d.webp"
 *   3. Count frames: ls frames/ | wc -l   (or dir frames\ /B | find /c ".webp" on Windows)
 *   4. Update FRAME_COUNT below with the actual number of extracted frames.
 */

/* ═══════════════════════════════════
   CONFIGURATION
═══════════════════════════════════ */
const FRAME_COUNT  = 145;   // 145 frames extracted from "video salle de bain.mp4"
const FRAME_DIR    = 'frames/';
const FRAME_SPEED  = 2.0;   // 1.8–2.2: higher = video completes earlier in scroll
const IMAGE_SCALE  = 0.86;  // 0.82–0.90: slight padding around frame edges

/* ═══════════════════════════════════
   ELEMENT REFS
═══════════════════════════════════ */
const canvas        = document.getElementById('canvas');
const ctx           = canvas.getContext('2d');
const canvasWrap    = document.getElementById('canvas-wrap');
const heroSection   = document.querySelector('.hero-standalone');
const loader        = document.getElementById('loader');
const loaderBar     = document.getElementById('loader-bar');
const loaderPercent = document.getElementById('loader-percent');
const scrollCont    = document.getElementById('scroll-container');
const marquee1      = document.getElementById('marquee-1');
const darkOverlay   = document.getElementById('dark-overlay');

/* ═══════════════════════════════════
   STATE
═══════════════════════════════════ */
const frames    = new Array(FRAME_COUNT);
let currentFrame = 0;
let bgColor      = '#071B3E';

/* ═══════════════════════════════════
   CANVAS SETUP & RESIZE
═══════════════════════════════════ */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w   = window.innerWidth;
  const h   = window.innerHeight;
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/* ═══════════════════════════════════
   FRAME DRAWING
═══════════════════════════════════ */
function sampleBgColor(img) {
  try {
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = 4;
    const tCtx = tmp.getContext('2d');
    tCtx.drawImage(img, 0, 0, 4, 4);
    const d = tCtx.getImageData(0, 0, 1, 1).data;
    return `rgb(${d[0]},${d[1]},${d[2]})`;
  } catch (e) {
    return '#071B3E';
  }
}

function drawFrame(index) {
  const img = frames[index];
  if (!img || !img.complete || !img.naturalWidth) return;

  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw    = iw * scale;
  const dh    = ih * scale;
  const dx    = (cw - dw) / 2;
  const dy    = (ch - dh) / 2;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

/* ═══════════════════════════════════
   FRAME PRELOADER
═══════════════════════════════════ */
function padNum(n, width) {
  return String(n).padStart(width, '0');
}

function loadFrames() {
  return new Promise((resolve) => {
    let loaded = 0;
    const total = FRAME_COUNT;

    function onFrameLoad(i, img) {
      // Sample bg color every ~20 frames for seamless edge fill
      if (i % 20 === 0) bgColor = sampleBgColor(img);
      loaded++;
      const pct = Math.round((loaded / total) * 100);
      loaderBar.style.width = pct + '%';
      loaderPercent.textContent = pct + '%';
      if (loaded === total) resolve();
    }

    function onFrameError() {
      loaded++;
      if (loaded === total) resolve();
    }

    // Phase 1: first 10 frames immediately (fast first paint)
    for (let i = 1; i <= Math.min(10, total); i++) {
      const img = new Image();
      const idx = i - 1;
      img.onload  = () => onFrameLoad(idx, img);
      img.onerror = onFrameError;
      img.src = `${FRAME_DIR}frame_${padNum(i, 4)}.webp`;
      frames[idx] = img;
    }

    // Phase 2: remaining frames in background
    for (let i = 11; i <= total; i++) {
      const img = new Image();
      const idx = i - 1;
      img.onload  = () => onFrameLoad(idx, img);
      img.onerror = onFrameError;
      img.src = `${FRAME_DIR}frame_${padNum(i, 4)}.webp`;
      frames[idx] = img;
    }
  });
}

/* ═══════════════════════════════════
   HERO ENTRANCE ANIMATION
═══════════════════════════════════ */
function animateHero() {
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  tl
    .to('.hero-standalone .section-label', {
      y: 0, opacity: 1, duration: 0.7
    })
    .to('.hero-heading .word', {
      y: 0, opacity: 1, duration: 1.2, stagger: 0.2
    }, '-=0.4')
    .to('.hero-tagline', {
      y: 0, opacity: 1, duration: 0.9
    }, '-=0.6')
    .to('.hero-meta', {
      opacity: 1, duration: 0.7
    }, '-=0.5')
    .to('.scroll-indicator', {
      opacity: 1, duration: 0.7
    }, '-=0.4');
}

/* ═══════════════════════════════════
   LENIS SMOOTH SCROLL
═══════════════════════════════════ */
function initLenis() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/* ═══════════════════════════════════
   HERO → CANVAS TRANSITION
   Circle-wipe reveal as hero scrolls away
═══════════════════════════════════ */
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;

      // Hero fades out quickly as scroll starts
      heroSection.style.opacity = Math.max(0, 1 - p * 18);
      heroSection.style.zIndex  = p > 0.06 ? '-1' : '10';

      // Canvas expands via circle clip-path
      const wipe   = Math.min(1, Math.max(0, (p - 0.005) / 0.075));
      const radius = wipe * 80;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    }
  });
}

/* ═══════════════════════════════════
   FRAME → SCROLL BINDING
═══════════════════════════════════ */
function initFrameScroll() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(
        Math.floor(accelerated * FRAME_COUNT),
        FRAME_COUNT - 1
      );
      if (index !== currentFrame) {
        currentFrame = index;
        if (index % 20 === 0 && frames[index]?.complete) {
          bgColor = sampleBgColor(frames[index]);
        }
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    }
  });
}

/* ═══════════════════════════════════
   DARK OVERLAY — fades in around stats section
═══════════════════════════════════ */
function initDarkOverlay() {
  const ENTER      = 0.48;
  const LEAVE      = 0.64;
  const FADE_RANGE = 0.03;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      let opacity = 0;
      if (p >= ENTER - FADE_RANGE && p < ENTER) {
        opacity = (p - (ENTER - FADE_RANGE)) / FADE_RANGE;
      } else if (p >= ENTER && p <= LEAVE) {
        opacity = 0.9;
      } else if (p > LEAVE && p <= LEAVE + FADE_RANGE) {
        opacity = 0.9 * (1 - (p - LEAVE) / FADE_RANGE);
      }
      darkOverlay.style.opacity = opacity;
    }
  });
}

/* ═══════════════════════════════════
   MARQUEE — horizontal text on scroll
═══════════════════════════════════ */
function initMarquee() {
  const speed    = parseFloat(marquee1.dataset.scrollSpeed) || -20;
  const textEl   = marquee1.querySelector('.marquee-text');
  const SHOW_IN  = 0.36;
  const SHOW_OUT = 0.68;

  // Scroll-driven horizontal movement
  gsap.to(textEl, {
    xPercent: speed,
    ease: 'none',
    scrollTrigger: {
      trigger: scrollCont,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
    }
  });

  // Visibility window
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      let o = 0;
      if (p > SHOW_IN && p < SHOW_OUT) {
        o = Math.min(1, (p - SHOW_IN) / 0.05)
          * (1 - Math.max(0, (p - (SHOW_OUT - 0.05)) / 0.05));
      }
      marquee1.style.opacity = o;
    }
  });
}

/* ═══════════════════════════════════
   SECTION POSITIONING
   Sections are absolute at midpoint of their enter/leave range
═══════════════════════════════════ */
function positionSections() {
  const totalH = scrollCont.offsetHeight;
  document.querySelectorAll('.scroll-section').forEach(sec => {
    const enter = parseFloat(sec.dataset.enter) / 100;
    const leave = parseFloat(sec.dataset.leave) / 100;
    const mid   = (enter + leave) / 2;
    sec.style.top       = (mid * totalH) + 'px';
    sec.style.transform = 'translateY(-50%)';
  });
}

/* ═══════════════════════════════════
   SECTION ANIMATION SYSTEM
   Each section gets a unique entrance animation
═══════════════════════════════════ */
function setupSections() {
  document.querySelectorAll('.scroll-section').forEach(section => {
    const type    = section.dataset.animation || 'fade-up';
    const persist = section.dataset.persist === 'true';
    const enter   = parseFloat(section.dataset.enter) / 100;
    const leave   = parseFloat(section.dataset.leave) / 100;

    const children = [
      ...section.querySelectorAll(
        '.section-label, .section-heading, .section-body, .section-note, ' +
        '.cta-button, .cta-contact, .stat'
      )
    ];

    const tl = gsap.timeline({ paused: true });

    switch (type) {
      case 'fade-up':
        tl.from(children, {
          y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out'
        });
        break;
      case 'slide-left':
        tl.from(children, {
          x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out'
        });
        break;
      case 'slide-right':
        tl.from(children, {
          x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out'
        });
        break;
      case 'scale-up':
        tl.from(children, {
          scale: 0.88, opacity: 0, stagger: 0.12, duration: 1.0, ease: 'power2.out'
        });
        break;
      case 'stagger-up':
        tl.from(children, {
          y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out'
        });
        break;
      case 'clip-reveal':
        tl.from(children, {
          clipPath: 'inset(100% 0 0 0)', opacity: 0,
          stagger: 0.15, duration: 1.2, ease: 'power4.inOut'
        });
        break;
    }

    ScrollTrigger.create({
      trigger: scrollCont,
      start: 'top top',
      end: 'bottom bottom',
      scrub: false,
      onUpdate(self) {
        const p = self.progress;

        if (p >= enter && p <= leave) {
          section.style.opacity = '1';
          section.classList.add('is-visible');
          if (tl.progress() === 0) tl.play();
        } else if (!persist) {
          section.classList.remove('is-visible');
          if (p < enter) {
            section.style.opacity = '0';
            tl.progress(0).pause();
          } else if (p > leave) {
            section.style.opacity = '0';
          }
        } else {
          // Persist = stays visible once entered
          if (p > leave) {
            section.style.opacity = '1';
            section.classList.add('is-visible');
          }
        }
      }
    });
  });
}

/* ═══════════════════════════════════
   COUNTER ANIMATIONS
   Numbers count up when stats section is visible
═══════════════════════════════════ */
function initCounters() {
  const statNumbers  = document.querySelectorAll('.stat-number');
  let countersPlayed = false;
  const ENTER = 0.48;
  const LEAVE = 0.64;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate(self) {
      const p = self.progress;

      if (p >= ENTER && p <= LEAVE && !countersPlayed) {
        countersPlayed = true;
        statNumbers.forEach(el => {
          const target   = parseFloat(el.dataset.value);
          const decimals = parseInt(el.dataset.decimals || '0');
          const obj      = { val: 0 };

          gsap.to(obj, {
            val: target,
            duration: 2.2,
            ease: 'power2.out',
            onUpdate() {
              el.textContent = decimals === 0
                ? Math.round(obj.val).toString()
                : obj.val.toFixed(decimals);
            },
            onComplete() {
              el.textContent = decimals === 0
                ? target.toString()
                : target.toFixed(decimals);
            }
          });
        });
      }

      // Reset counters so they replay on re-enter
      if (p < ENTER - 0.02 || p > LEAVE + 0.02) {
        if (countersPlayed) {
          countersPlayed = false;
          statNumbers.forEach(el => { el.textContent = '0'; });
        }
      }
    }
  });
}

/* ═══════════════════════════════════
   INIT
═══════════════════════════════════ */
async function init() {
  // Register GSAP plugin
  gsap.registerPlugin(ScrollTrigger);

  // Position sections relative to scroll container height
  positionSections();
  window.addEventListener('resize', () => {
    positionSections();
    resizeCanvas();
  });

  // Load all frames
  await loadFrames();

  // Hide loader with fade
  gsap.to(loader, {
    opacity: 0,
    duration: 0.8,
    ease: 'power2.inOut',
    onComplete() {
      loader.style.display = 'none';
      drawFrame(0);
      animateHero();
    }
  });

  // Boot scroll systems
  const lenis = initLenis();
  window._lenis = lenis; // exposé pour site.js (navigation ancres)
  initHeroTransition();
  initFrameScroll();
  initDarkOverlay();
  initMarquee();
  setupSections();
  initCounters();
}

init();
