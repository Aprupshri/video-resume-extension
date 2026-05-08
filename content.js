(() => {
  'use strict';

  // --- Config ---
  const SAVE_INTERVAL_MS = 5000;       // save every 5 seconds while playing
  const MIN_SAVE_TIME = 10;            // don't save if under 10 seconds (start of video)
  const RESUME_THRESHOLD = 5;          // don't resume if saved time is within 5s of start
  const END_THRESHOLD = 30;            // don't resume if within 30s of the end (treat as finished)
  const STORAGE_PREFIX = 'vr_';        // storage key prefix
  const MAX_ENTRIES = 500;             // max number of saved videos in storage

  // --- Helpers ---
  function getKey(url) {
    try {
      const u = new URL(url);
      // Use origin + pathname (ignore query/hash for generic pages,
      // but keep search for sites that use ?v= style params)
      const key = u.origin + u.pathname + (u.search || '');
      return STORAGE_PREFIX + key.slice(0, 200); // cap key length
    } catch {
      return STORAGE_PREFIX + url.slice(0, 200);
    }
  }

  function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    return `${m}:${String(s).padStart(2,'0')}`;
  }

  function showToast(message, color = '#1a1a2e') {
    // Remove any existing toast
    const existing = document.getElementById('vr-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'vr-toast';
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      background: color,
      color: '#fff',
      padding: '10px 18px',
      borderRadius: '8px',
      fontSize: '14px',
      fontFamily: 'system-ui, sans-serif',
      fontWeight: '500',
      zIndex: '2147483647',
      boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
      opacity: '0',
      transform: 'translateY(10px)',
      transition: 'opacity 0.3s, transform 0.3s',
      pointerEvents: 'none',
      maxWidth: '320px',
      lineHeight: '1.4',
    });
    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    // Animate out
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // --- Storage helpers ---
  async function saveTime(key, currentTime, duration) {
    const title = document.title?.trim() || '';
    return new Promise(resolve => {
      chrome.storage.local.set({ [key]: { t: Math.floor(currentTime), d: Math.floor(duration || 0), saved: Date.now(), title } }, resolve);
    });
  }

  async function loadTime(key) {
    return new Promise(resolve => {
      chrome.storage.local.get(key, result => resolve(result[key] || null));
    });
  }

  async function pruneOldEntries() {
    return new Promise(resolve => {
      chrome.storage.local.get(null, items => {
        const entries = Object.entries(items)
          .filter(([k]) => k.startsWith(STORAGE_PREFIX))
          .sort(([, a], [, b]) => (a.saved || 0) - (b.saved || 0));

        if (entries.length > MAX_ENTRIES) {
          const toRemove = entries.slice(0, entries.length - MAX_ENTRIES).map(([k]) => k);
          chrome.storage.local.remove(toRemove, resolve);
        } else {
          resolve();
        }
      });
    });
  }

  // --- Video tracking ---
  const trackedVideos = new WeakSet();
  let saveTimer = null;

  function setupVideo(video) {
    if (trackedVideos.has(video)) return;
    trackedVideos.add(video);

    const key = getKey(window.location.href);
    let resumed = false;
    let lastSavedTime = 0;

    // Try to restore saved time once video metadata is ready
    async function tryResume() {
      if (resumed) return;
      if (!video.duration || isNaN(video.duration)) return;
      resumed = true;

      const saved = await loadTime(key);
      if (!saved || !saved.t) return;

      const savedTime = saved.t;
      const duration = video.duration;

      if (savedTime < RESUME_THRESHOLD) return;
      if (duration > 0 && savedTime > duration - END_THRESHOLD) return;

      video.currentTime = savedTime;
      showToast(`▶ Resumed from ${formatTime(savedTime)}`, '#0f3460');
    }

    if (video.readyState >= 1) {
      tryResume();
    } else {
      video.addEventListener('loadedmetadata', tryResume, { once: true });
    }

    // Save periodically while playing
    function onTimeUpdate() {
      if (video.paused || video.ended) return;
      if (Math.abs(video.currentTime - lastSavedTime) < 2) return; // don't spam

      const t = video.currentTime;
      if (t < MIN_SAVE_TIME) return;
      if (video.duration && t > video.duration - END_THRESHOLD) return;

      lastSavedTime = t;

      // Debounce saves
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        await saveTime(key, t, video.duration);
      }, 1000);
    }

    // Clear saved time when video ends (watched it fully)
    async function onEnded() {
      const saved = await loadTime(key);
      if (saved) {
        chrome.storage.local.remove(key);
      }
    }

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('ended', onEnded);
  }

  // Observe DOM for videos added dynamically (SPAs, lazy-loaded players)
  function scanForVideos() {
    document.querySelectorAll('video').forEach(setupVideo);
  }

  const observer = new MutationObserver(() => scanForVideos());
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Initial scan
  scanForVideos();

  // Periodic prune to keep storage lean
  pruneOldEntries();
})();
