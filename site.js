(() => {
  const repo = 'jebnazar/jebnazar.github.io';
  const latestApk = `https://github.com/${repo}/releases/latest/download/JebNazar.apk`;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress');
  const hero = document.getElementById('top');
  const mobileBar = document.getElementById('mobile-bar');
  const mobileBarStatus = document.getElementById('mobile-bar-status');
  const mobileBarLink = mobileBar ? mobileBar.querySelector('a') : null;
  const releaseStatus = document.getElementById('release-status');
  const installStatus = document.getElementById('install-release-status');
  const shaValue = document.getElementById('sha256-value');
  const copyBtn = document.getElementById('copy-sha256');
  const webviewHint = document.getElementById('webview-hint');
  const video = document.getElementById('launch-video');
  const fullscreenButton = document.getElementById('video-fullscreen');
  const downloads = [...document.querySelectorAll('[data-download]')];
  const checksums = [...document.querySelectorAll('[data-checksum]')];
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  const parallaxes = [...document.querySelectorAll('[data-parallax]')];

  // Enable reveal styles only when JS runs.
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-ready');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const delay = Number(entry.target.dataset.revealDelay || 0);
        if (delay > 0) entry.target.style.transitionDelay = `${delay}ms`;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => observer.observe(el));
  }

  // Keep direct one-click APK download links active before fetch resolves.
  downloads.forEach(link => { link.href = latestApk; });
  checksums.forEach(link => { link.href = `${latestApk}.sha256`; });

  // Helpful tip for WhatsApp/Instagram/in-app WebViews.
  if (webviewHint && /WhatsApp|Instagram|FBAN|FBAV|Line\/|Twitter|Snapchat|; wv\)/i.test(navigator.userAgent)) {
    webviewHint.hidden = false;
  }

  // Fullscreen video control preserving natural 9:16 portrait ratio.
  if (video && fullscreenButton) {
    fullscreenButton.addEventListener('click', () => {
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

  // One-click SHA-256 copy button.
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

  // Scroll progress bar, header state, sticky mobile bar, and subtle parallax.
  let ticking = false;
  function updateScroll() {
    const y = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll))})`;
    }
    if (header) {
      header.classList.toggle('is-scrolled', y > 24);
    }
    if (mobileBar && hero) {
      const show = y > Math.max(260, hero.offsetHeight - 120);
      mobileBar.classList.toggle('is-visible', show);
      mobileBar.setAttribute('aria-hidden', String(!show));
      if (mobileBarLink) mobileBarLink.tabIndex = show ? 0 : -1;
    }
    if (!reducedMotion && window.innerWidth > 760) {
      parallaxes.forEach(el => {
        const speed = Number(el.dataset.parallax || 0);
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - window.innerHeight / 2;
        const shift = Math.max(-28, Math.min(28, centerOffset * speed));
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      });
    } else {
      parallaxes.forEach(el => { el.style.transform = ''; });
    }
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  // Fetch latest build number and optional SHA-256 digest.
  async function loadRelease() {
    try {
      const response = await fetch(new URL('latest-android.txt', document.baseURI), { cache: 'no-store' });
      if (!response.ok) throw new Error('Version feed unavailable');
      const match = /^android-([1-9][0-9]{0,9})$/.exec((await response.text()).trim());
      if (!match || Number(match[1]) > 2100000000) throw new Error('Invalid version');

      const version = match[1];
      const apk = `https://github.com/${repo}/releases/download/android-${version}/JebNazar.apk`;
      downloads.forEach(link => { link.href = apk; });
      checksums.forEach(link => { link.href = `${apk}.sha256`; });
      if (releaseStatus) releaseStatus.textContent = `Build ${version} · Android 8.0+ · ~31 MB`;
      if (installStatus) installStatus.textContent = `Latest signed build ${version} · Android 8.0+ · ~31 MB`;
      if (mobileBarStatus) mobileBarStatus.textContent = `Build ${version} · Android 8.0+`;

      if (shaValue) {
        try {
          const shaResp = await fetch(`${apk}.sha256`, { cache: 'no-store' });
          if (shaResp.ok) {
            const digest = (await shaResp.text()).trim().split(/\s+/)[0];
            if (/^[0-9a-f]{64}$/i.test(digest)) {
              shaValue.textContent = digest;
              if (copyBtn) copyBtn.hidden = false;
            }
          }
        } catch (_) {
          // Cross-origin checksum fetch may be blocked; the direct .sha256 link remains available.
        }
      }
    } catch (_) {
      if (releaseStatus) releaseStatus.textContent = 'Latest signed APK · ~31 MB';
      if (installStatus) installStatus.textContent = 'Latest signed APK · Android 8.0+ · ~31 MB';
    }
  }

  loadRelease();
})();
