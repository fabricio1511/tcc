/* ==========================================================================
   VANTS ROBOTICS — INTERACTIVE PRESENTATION ENGINE
   ========================================================================== */
(() => {
  'use strict';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  let current = 0;
  let wheelLock = false;
  let timerSeconds = 0;

  const progressFill = document.getElementById('progress-fill');
  const sectionPill = document.getElementById('section-pill');
  const counterEl = document.getElementById('dock-counter');
  const overviewModal = document.getElementById('overview-modal');
  const overviewGrid = document.getElementById('overview-grid');
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');
  const notesDrawer = document.getElementById('notes-drawer');
  const notesBody = document.getElementById('notes-body');
  const notesTimer = document.getElementById('notes-timer');
  const btnNotes = document.getElementById('btn-notes');
  const pitchVideo = document.getElementById('pitch-video');
  const pitchInput = document.getElementById('pitch-file-input');
  const pitchStatus = document.getElementById('pitch-file-status');
  const protoReel = document.getElementById('proto-reel-video');
  const vidTabs = Array.from(document.querySelectorAll('.vid-tab'));

  function selectPitchSource(src, label, autoplay = false) {
    if (!pitchVideo) return;
    pitchVideo.pause();
    pitchVideo.src = src;
    pitchVideo.load();
    if (autoplay) pitchVideo.play().catch(() => {});
    if (pitchStatus && label) pitchStatus.textContent = label;
    vidTabs.forEach(t => t.classList.toggle('active', t.dataset.src === src));
  }

  vidTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      selectPitchSource(tab.dataset.src, tab.dataset.label, false);
    });
  });

  document.getElementById('reel-card')?.addEventListener('click', () => {
    const reelTab = vidTabs.find(t => t.dataset.src === 'assets/reel_real.mp4');
    goTo(7); // Slide 08 (Pitch / Vídeo)
    if (reelTab) selectPitchSource(reelTab.dataset.src, reelTab.dataset.label, true);
  });

  // --------------------------------------------------------------------------
  // 1. SLIDE NAVIGATION & ANIMATION STATE
  // --------------------------------------------------------------------------
  function goTo(index) {
    const target = Math.max(0, Math.min(totalSlides - 1, index));
    if (target === current && slides[current].classList.contains('active')) return;

    // Pause video if leaving pitch slide; manage Slide 7 ambient reel playback
    if (pitchVideo && slides[current]?.id === 'slide-pitch' && target !== current) {
      pitchVideo.pause();
    }
    if (protoReel) {
      if (slides[target]?.id === 'slide-prototipo') {
        protoReel.play().catch(() => {});
      } else {
        protoReel.pause();
      }
    }

    slides.forEach((s, i) => {
      s.classList.remove('active', 'prev');
      if (i < target) s.classList.add('prev');
    });

    current = target;
    const activeSlide = slides[current];
    activeSlide.classList.add('active');

    // Update top progress, section label, counter, URL hash
    const pct = ((current + 1) / totalSlides) * 100;
    progressFill.style.width = `${pct}%`;
    sectionPill.textContent = activeSlide.dataset.section || '';
    counterEl.textContent = `${String(current + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
    history.replaceState(null, '', `#slide-${current + 1}`);

    // Update presenter notes
    notesBody.textContent = activeSlide.dataset.notes || '';

    // Subtle aurora parallax shift per slide
    const a1 = document.querySelector('.aurora-1');
    const a2 = document.querySelector('.aurora-2');
    if (a1 && a2) {
      const shift = (current - 5) * 18;
      a1.style.transform = `translate3d(${shift}px, ${shift * 0.4}px, 0)`;
      a2.style.transform = `translate3d(${-shift}px, ${-shift * 0.3}px, 0)`;
    }

    // Trigger animated counters on active slide
    runCounters(activeSlide);
    syncOverviewHighlight();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  // Animated count-up numbers
  function runCounters(slideEl) {
    slideEl.querySelectorAll('[data-count]').forEach(el => {
      const target = parseFloat(el.dataset.count);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const duration = 850;
      const start = performance.now();

      function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        const formatted = decimals > 0
          ? val.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
          : Math.round(val).toLocaleString('pt-BR');
        el.textContent = `${prefix}${formatted}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  // --------------------------------------------------------------------------
  // 2. KEYBOARD, WHEEL, TOUCH & BUTTON CONTROLS
  // --------------------------------------------------------------------------
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'Escape') {
      closeModals();
      return;
    }
    if (overviewModal.classList.contains('open') || lightboxModal.classList.contains('open')) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        if (document.activeElement === pitchVideo) return;
        e.preventDefault();
        next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
      case 'Backspace':
        e.preventDefault();
        prev();
        break;
      case 'Home':
        e.preventDefault();
        goTo(0);
        break;
      case 'End':
        e.preventDefault();
        goTo(totalSlides - 1);
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
      case 'o':
      case 'O':
        toggleOverview();
        break;
      case 'p':
      case 'P':
        toggleNotes();
        break;
    }
  });

  window.addEventListener('wheel', (e) => {
    if (overviewModal.classList.contains('open') || lightboxModal.classList.contains('open')) return;
    if (wheelLock || Math.abs(e.deltaY) < 28) return;
    wheelLock = true;
    if (e.deltaY > 0) next();
    else prev();
    setTimeout(() => { wheelLock = false; }, 520);
  }, { passive: true });

  // Touch swipe support
  let touchX = null;
  window.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 55) dx < 0 ? next() : prev();
    touchX = null;
  }, { passive: true });

  document.getElementById('btn-prev').addEventListener('click', prev);
  document.getElementById('btn-next').addEventListener('click', next);
  document.getElementById('btn-start').addEventListener('click', () => goTo(1));
  document.getElementById('brand-home').addEventListener('click', () => goTo(0));
  document.getElementById('btn-overview').addEventListener('click', toggleOverview);
  document.getElementById('btn-close-overview').addEventListener('click', toggleOverview);
  document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);
  btnNotes.addEventListener('click', toggleNotes);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function toggleOverview() {
    overviewModal.classList.toggle('open');
  }

  function toggleNotes() {
    const isOpen = notesDrawer.classList.toggle('open');
    btnNotes.classList.toggle('active-toggle', isOpen);
  }

  function closeModals() {
    overviewModal.classList.remove('open');
    lightboxModal.classList.remove('open');
  }

  // Build Overview Modal Tiles
  slides.forEach((s, i) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'overview-tile';
    tile.style.textAlign = 'left';
    tile.innerHTML = `
      <span class="num">${String(i + 1).padStart(2, '0')} · ${s.dataset.section || 'CAPA'}</span>
      <span class="ttl">${s.dataset.title || `Slide ${i + 1}`}</span>
    `;
    tile.addEventListener('click', () => {
      goTo(i);
      overviewModal.classList.remove('open');
    });
    overviewGrid.appendChild(tile);
  });

  function syncOverviewHighlight() {
    Array.from(overviewGrid.children).forEach((el, i) => {
      el.classList.toggle('current', i === current);
    });
  }

  // --------------------------------------------------------------------------
  // 3. INTERACTIVE 5-STAGE PIPELINE (SLIDE 06)
  // --------------------------------------------------------------------------
  const pipeNodes = Array.from(document.querySelectorAll('.pipe-node'));
  const pipeDetailText = document.getElementById('pipe-detail-text');
  const pipeDetailTag = document.getElementById('pipe-detail-tag');
  let pipeIndex = 0;

  function activatePipe(idx) {
    pipeIndex = idx;
    pipeNodes.forEach((n, i) => n.classList.toggle('is-active', i === idx));
    const node = pipeNodes[idx];
    if (node && pipeDetailText && pipeDetailTag) {
      pipeDetailTag.textContent = node.dataset.stage || '';
      pipeDetailText.textContent = node.dataset.detail || '';
    }
  }

  pipeNodes.forEach((node, i) => {
    node.addEventListener('click', () => activatePipe(i));
    node.addEventListener('mouseenter', () => activatePipe(i));
  });

  setInterval(() => {
    if (slides[current]?.id === 'slide-arquitetura') {
      activatePipe((pipeIndex + 1) % pipeNodes.length);
    }
  }, 3800);

  // --------------------------------------------------------------------------
  // 4. INTERACTIVE FINANCIAL SCENARIO SIMULATOR (SLIDE 09)
  // --------------------------------------------------------------------------
  const scenarios = {
    24: {
      rev: 'R$ 36.000',
      margin: 'R$ 12.000',
      net: '+R$ 400',
      note: 'Ponto de equilíbrio operacional: paga 100% do investimento inicial (R$ 8.000) + custos fixos anuais (R$ 3.600).'
    },
    30: {
      rev: 'R$ 45.000',
      margin: 'R$ 15.000',
      net: '+R$ 3.400',
      note: 'Cenário conservador do 1º ano (~2,5 kits/mês): operação já lucrativa e caixa positivo após pagar toda a estrutura.'
    },
    50: {
      rev: 'R$ 75.000',
      margin: 'R$ 25.000',
      net: '+R$ 13.400',
      note: 'Cenário de escala institucional (~4 kits/mês): margem robusta para reinvestir em novos módulos e P&D.'
    },
    100: {
      rev: 'R$ 150.000',
      margin: 'R$ 50.000',
      net: '+R$ 38.400',
      note: 'Expansão regional B2B: ganho de escala em compras e distribuição para redes de ensino e laboratórios.'
    }
  };

  const simTabs = Array.from(document.querySelectorAll('.sim-tab'));
  const simRev = document.getElementById('sim-rev');
  const simMargin = document.getElementById('sim-margin');
  const simNet = document.getElementById('sim-net');
  const simNote = document.getElementById('sim-note');

  simTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const k = tab.dataset.kits;
      const sc = scenarios[k];
      if (!sc) return;
      simTabs.forEach(t => t.classList.toggle('active', t === tab));
      simRev.textContent = sc.rev;
      simMargin.textContent = sc.margin;
      simNet.textContent = sc.net;
      simNote.textContent = sc.note;
    });
  });

  // --------------------------------------------------------------------------
  // 5. IMAGE LIGHTBOX & LOCAL PITCH VIDEO HOT-SWAP
  // --------------------------------------------------------------------------
  document.querySelectorAll('[data-zoom]').forEach(el => {
    el.addEventListener('click', () => {
      const img = el.querySelector('img');
      if (!img) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxModal.classList.add('open');
    });
  });

  lightboxModal.addEventListener('click', () => lightboxModal.classList.remove('open'));

  document.getElementById('btn-swap-video')?.addEventListener('click', () => pitchInput?.click());
  pitchInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file || !pitchVideo) return;
    const url = URL.createObjectURL(file);
    pitchVideo.src = url;
    pitchVideo.load();
    if (pitchStatus) pitchStatus.textContent = `Carregado: ${file.name}`;
  });

  // --------------------------------------------------------------------------
  // 6. CURSOR SPECULAR GLOW ON CARDS
  // --------------------------------------------------------------------------
  document.addEventListener('mousemove', (e) => {
    document.querySelectorAll('.slide.active .card').forEach(card => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  }, { passive: true });

  // --------------------------------------------------------------------------
  // 7. PRESENTER TIMER (INSIDE NOTES DRAWER)
  // --------------------------------------------------------------------------
  setInterval(() => {
    timerSeconds++;
    const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const ss = String(timerSeconds % 60).padStart(2, '0');
    if (notesTimer) notesTimer.textContent = `⏱ ${mm}:${ss}`;
  }, 1000);

  // --------------------------------------------------------------------------
  // 8. AMBIENT NEURAL PARTICLE MESH CANVAS (LIGHTWEIGHT 60FPS)
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('ambient-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  const particles = [];
  const COUNT = 44;

  function resizeCanvas() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: Math.random() * 1.6 + 0.8
    });
  }

  function animateMesh() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < COUNT; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(92, 225, 230, 0.38)';
      ctx.fill();

      for (let j = i + 1; j < COUNT; j++) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 155) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(43, 131, 255, ${(1 - dist / 155) * 0.14})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(animateMesh);
  }
  animateMesh();

  // Initialize from hash or slide 0
  const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
  const startIdx = hashMatch ? parseInt(hashMatch[1], 10) - 1 : 0;
  goTo(startIdx);
  activatePipe(0);
})();
