(() => {
  const repo = 'jebnazar/jebnazar.github.io';
  const latestApk = `https://github.com/${repo}/releases/latest/download/JebNazar.apk`;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const header = document.getElementById('site-header');
  const themeToggle = document.getElementById('theme-toggle');
  const progressBar = document.getElementById('scroll-progress');
  const hero = document.getElementById('top');
  const deviceFrame = document.getElementById('device-frame');
  const mobileBar = document.getElementById('mobile-bar');
  const mobileBarStatus = document.getElementById('mobile-bar-status');
  const mobileBarLink = mobileBar ? mobileBar.querySelector('a') : null;
  const heroBadge = document.getElementById('hero-badge');
  const releaseStatus = document.getElementById('release-status');
  const installStatus = document.getElementById('install-release-status');
  const shaValue = document.getElementById('sha256-value');
  const copyBtn = document.getElementById('copy-sha256');
  const webviewHint = document.getElementById('webview-hint');
  const video = document.getElementById('launch-video');
  const playOverlay = document.getElementById('video-play-overlay');
  const heroPlay = document.getElementById('hero-play');
  const fullscreenButton = document.getElementById('video-fullscreen');
  const downloads = [...document.querySelectorAll('[data-download]')];
  const checksums = [...document.querySelectorAll('[data-checksum]')];
  const reveals = [...document.querySelectorAll('[data-reveal]')];

  // Dark / Light mode toggle (persisted, respects system preference by default).
  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    if (themeToggle) {
      const dark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  };
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('jebnazar-theme', next); } catch (_) {}
    });
  }

  // Keep direct one-click APK download links ready immediately.
  downloads.forEach(link => { link.href = latestApk; });
  checksums.forEach(link => { link.href = `${latestApk}.sha256`; });

  // Detect common in-app WebViews and show a clean Chrome handoff hint.
  if (webviewHint && /WhatsApp|Instagram|FBAN|FBAV|Line\/|Twitter|Snapchat|; wv\)/i.test(navigator.userAgent)) {
    webviewHint.hidden = false;
  }

  function startVideo() {
    if (!video) return;
    video.controls = true;
    if (playOverlay) playOverlay.classList.add('is-hidden');
    video.play().catch(() => {});
  }

  if (playOverlay) {
    playOverlay.addEventListener('click', startVideo);
  }
  if (video) {
    video.addEventListener('play', () => {
      video.controls = true;
      if (playOverlay) playOverlay.classList.add('is-hidden');
    });
  }

  // Hero "Watch 30s tour" button scrolls to the video (if stacked) and starts playback.
  if (video && heroPlay) {
    heroPlay.addEventListener('click', () => {
      if (window.innerWidth <= 980) {
        video.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
      startVideo();
    });
  }

  // Fullscreen video control preserving exact 9:16 portrait ratio.
  if (video && fullscreenButton) {
    fullscreenButton.addEventListener('click', () => {
      video.controls = true;
      if (playOverlay) playOverlay.classList.add('is-hidden');
      if (video.requestFullscreen) {
        video.requestFullscreen().catch(() => {});
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      } else if (video.webkitRequestFullscreen) {
        video.webkitRequestFullscreen();
      }
      if (video.paused) video.play().catch(() => {});
    });
  }

  // Subtle 3D tilt on the hero phone video bezel (desktop pointer only).
  if (deviceFrame && finePointer && !reducedMotion) {
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = null;
    const renderTilt = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      deviceFrame.style.transform = `rotateX(${currentY.toFixed(2)}deg) rotateY(${currentX.toFixed(2)}deg)`;
      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        raf = requestAnimationFrame(renderTilt);
      } else {
        raf = null;
      }
    };
    deviceFrame.addEventListener('pointermove', e => {
      const r = deviceFrame.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      targetX = nx * 7;
      targetY = -ny * 5;
      if (!raf) raf = requestAnimationFrame(renderTilt);
    });
    deviceFrame.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = requestAnimationFrame(renderTilt);
    });
  }

  // Subtle radial spotlight tracking on Bento feature cards.
  if (finePointer) {
    document.querySelectorAll('[data-spotlight]').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Interactive Bento Preview 1: Payment method pills
  const methodStatus = document.getElementById('method-status');
  const methodNotes = {
    Cash: 'Recorded as <strong>Cash</strong> · no UPI app needed',
    Card: 'Recorded as <strong>Card</strong> · tracked in monthly total',
    UPI: 'Recorded as <strong>UPI</strong> · or hand off via QR/UPI ID',
    Other: 'Recorded as <strong>Other</strong> · always editable in History',
  };
  document.querySelectorAll('[data-method]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-method]').forEach(b => b.classList.toggle('is-active', b === btn));
      if (methodStatus) methodStatus.innerHTML = methodNotes[btn.dataset.method] || '';
    });
  });

  // Interactive Bento Preview 2: 7D / 30D Analytics toggle
  const rangeData = {
    '7d': {
      total: '₹2,680 left',
      pct: '73%',
      meta: '73% of ₹10,000 monthly budget used',
      bars: ['42%', '70%', '50%', '92%', '58%', '76%', '62%'],
    },
    '30d': {
      total: '₹7,320 spent',
      pct: '64%',
      meta: 'Top category: Food & Drink (64% of total)',
      bars: ['56%', '44%', '82%', '68%', '95%', '52%', '74%'],
    },
  };
  document.querySelectorAll('[data-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      const info = rangeData[btn.dataset.range];
      if (!info) return;
      document.querySelectorAll('[data-range]').forEach(b => b.classList.toggle('is-active', b === btn));
      const totalEl = document.getElementById('range-total');
      const barEl = document.getElementById('budget-bar');
      const metaEl = document.getElementById('range-meta');
      const chartBars = document.querySelectorAll('#chart-bars i');
      if (totalEl) totalEl.textContent = info.total;
      if (barEl) barEl.style.width = info.pct;
      if (metaEl) metaEl.textContent = info.meta;
      chartBars.forEach((bar, i) => bar.style.setProperty('--h', info.bars[i] || '50%'));
    });
  });

  // Interactive Bento Preview 3: Equal / Custom group splits
  const splitData = {
    equal: [['A', 'Alex', '₹300'], ['R', 'Riya', '₹300'], ['S', 'Sam', '₹300']],
    custom: [['A', 'Alex', '₹500'], ['R', 'Riya', '₹200'], ['S', 'Sam', '₹200']],
  };
  document.querySelectorAll('[data-split]').forEach(btn => {
    btn.addEventListener('click', () => {
      const rows = splitData[btn.dataset.split];
      if (!rows) return;
      document.querySelectorAll('[data-split]').forEach(b => b.classList.toggle('is-active', b === btn));
      const list = document.getElementById('split-list');
      if (list) {
        list.innerHTML = rows.map(([i, name, amt]) => `<div><span><b class="av">${i}</b>${name}</span><strong>${amt}</strong></div>`).join('');
      }
    });
  });

  // Choreographed IntersectionObserver scroll reveals
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-ready');
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const delay = Number(entry.target.dataset.revealDelay || 0);
        if (delay > 0) entry.target.style.transitionDelay = `${delay}ms`;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
    reveals.forEach(el => io.observe(el));
  }

  // Scroll progress bar, frosted header state, sticky mobile bar
  let ticking = false;
  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll))})`;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (mobileBar && hero) {
      const show = y > Math.max(280, hero.offsetHeight - 160);
      mobileBar.classList.toggle('is-visible', show);
      mobileBar.setAttribute('aria-hidden', String(!show));
      if (mobileBarLink) mobileBarLink.tabIndex = show ? 0 : -1;
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // One-click SHA-256 copy
  if (copyBtn && shaValue) {
    copyBtn.addEventListener('click', async () => {
      const digest = shaValue.textContent.trim();
      if (!/^[0-9a-f]{64}$/i.test(digest)) return;
      try {
        await navigator.clipboard.writeText(digest);
        copyBtn.textContent = 'Copied!';
      } catch (_) {
        copyBtn.textContent = 'Select text';
      }
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
    });
  }

  // Live release feed + optional SHA-256 fetch
  async function loadRelease() {
    try {
      const resp = await fetch(new URL('latest-android.txt', document.baseURI), { cache: 'no-store' });
      if (!resp.ok) throw new Error('feed error');
      const match = /^android-([1-9][0-9]{0,9})$/.exec((await resp.text()).trim());
      if (!match || Number(match[1]) > 2100000000) throw new Error('invalid version');

      const version = match[1];
      const apk = `https://github.com/${repo}/releases/download/android-${version}/JebNazar.apk`;
      downloads.forEach(link => { link.href = apk; });
      checksums.forEach(link => { link.href = `${apk}.sha256`; });
      if (heroBadge) heroBadge.textContent = `Build ${version} · Android 8.0+ · Signed APK`;
      if (releaseStatus) releaseStatus.textContent = `Latest build ${version} · ~31 MB`;
      if (installStatus) installStatus.textContent = `Latest signed build ${version} · Android 8.0+ · ~31 MB`;
      if (mobileBarStatus) mobileBarStatus.textContent = `Build ${version} · Android 8.0+`;

      if (shaValue) {
        try {
          // Same-origin checksum file avoids CORS errors and GitHub API rate limits.
          const shaResp = await fetch(new URL('latest-android.sha256', document.baseURI), { cache: 'no-store' });
          if (shaResp.ok) {
            const digest = (await shaResp.text()).trim().split(/\s+/)[0];
            if (/^[0-9a-f]{64}$/i.test(digest)) {
              shaValue.textContent = digest;
              if (copyBtn) copyBtn.hidden = false;
            }
          }
        } catch (_) {}
      }
    } catch (_) {
      // Keep direct latest-release APK links active.
    }
  }

  loadRelease();
})();
