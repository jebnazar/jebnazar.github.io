(() => {
  const repo = 'jebnazar/jebnazar.github.io';
  const latestApk = `https://github.com/${repo}/releases/latest/download/JebNazar.apk`;
  const releaseStatus = document.getElementById('release-status');
  const installStatus = document.getElementById('install-release-status');
  const shaValue = document.getElementById('sha256-value');
  const webviewHint = document.getElementById('webview-hint');
  const video = document.getElementById('launch-video');
  const fullscreenButton = document.getElementById('video-fullscreen');
  const downloads = [...document.querySelectorAll('[data-download]')];
  const checksums = [...document.querySelectorAll('[data-checksum]')];

  // Always keep direct one-click APK download links ready even before fetch resolves.
  downloads.forEach(link => { link.href = latestApk; });
  checksums.forEach(link => { link.href = `${latestApk}.sha256`; });

  // Surface a helpful tip for users opening the link inside WhatsApp/Instagram/etc.
  if (webviewHint && /WhatsApp|Instagram|FBAN|FBAV|Line\/|Twitter|Snapchat|; wv\)/i.test(navigator.userAgent)) {
    webviewHint.hidden = false;
  }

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
      if (releaseStatus) releaseStatus.textContent = `Latest signed build ${version} · Android 8.0+ · ~31 MB`;
      if (installStatus) installStatus.textContent = `Latest signed build ${version} · Android 8.0+ · ~31 MB`;

      if (shaValue) {
        try {
          const shaResp = await fetch(`${apk}.sha256`, { cache: 'no-store' });
          if (shaResp.ok) {
            const digest = (await shaResp.text()).trim().split(/\s+/)[0];
            if (/^[0-9a-f]{64}$/i.test(digest)) shaValue.textContent = digest;
          }
        } catch (_) {
          // Cross-origin checksum fetch may be blocked in strict browsers; the link stays direct.
        }
      }
    } catch (_) {
      // Keep direct latest-release APK links active even when version feed fetch fails.
      if (releaseStatus) releaseStatus.textContent = 'Latest signed APK · Android 8.0+ · ~31 MB';
      if (installStatus) installStatus.textContent = 'Latest signed APK · Android 8.0+ · ~31 MB';
    }
  }

  loadRelease();
})();
