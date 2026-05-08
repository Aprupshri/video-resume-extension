'use strict';

const STORAGE_PREFIX = 'vr_';

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  return `${m}:${String(s).padStart(2,'0')}`;
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  if (m > 0) return `${m}m ago`;
  return 'just now';
}

function getFavicon(urlKey) {
  // urlKey is like "vr_https://example.com/path"
  try {
    const raw = urlKey.slice(STORAGE_PREFIX.length);
    const u = new URL(raw);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=32`;
  } catch {
    return null;
  }
}

function getDomain(urlKey) {
  try {
    const raw = urlKey.slice(STORAGE_PREFIX.length);
    const u = new URL(raw);
    return u.hostname.replace('www.', '');
  } catch {
    return urlKey.slice(STORAGE_PREFIX.length, 40);
  }
}

function getFullUrl(urlKey) {
  return urlKey.slice(STORAGE_PREFIX.length);
}

// --- Render saved entries ---
function renderEntries(items) {
  const container = document.getElementById('entries');
  const empty = document.getElementById('empty');

  const entries = Object.entries(items)
    .filter(([k]) => k.startsWith(STORAGE_PREFIX))
    .sort(([, a], [, b]) => (b.saved || 0) - (a.saved || 0));

  if (entries.length === 0) {
    empty.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(empty);
    return;
  }

  empty.style.display = 'none';
  container.innerHTML = '';

  entries.forEach(([key, val]) => {
    const div = document.createElement('div');
    div.className = 'entry';

    const favicon = getFavicon(key);
    const domain = getDomain(key);
    const url = getFullUrl(key);

    const displayTitle = val.title || domain;
    div.innerHTML = `
      <div class="entry-icon">
        ${favicon ? `<img src="${favicon}" onerror="this.parentElement.textContent='🎬'" />` : '🎬'}
      </div>
      <div class="entry-info">
        <div class="entry-domain">${displayTitle}</div>
        <div class="entry-time">⏱ ${formatTime(val.t)}${val.d ? ` / ${formatTime(val.d)}` : ''}</div>
        <div class="entry-age">${domain} · ${val.saved ? timeAgo(val.saved) : ''}</div>
      </div>
      <button class="entry-del" title="Remove">✕</button>
    `;

    // Click entry → open the URL
    div.addEventListener('click', (e) => {
      if (e.target.classList.contains('entry-del')) return;
      chrome.tabs.create({ url });
    });

    // Delete button
    div.querySelector('.entry-del').addEventListener('click', (e) => {
      e.stopPropagation();
      chrome.storage.local.remove(key, () => loadAndRender());
    });

    container.appendChild(div);
  });
}

function loadAndRender() {
  chrome.storage.local.get(null, renderEntries);
}

// --- Status bar: check if current tab has a video ---
async function updateStatus() {
  const dot = document.getElementById('status-dot');
  const text = document.getElementById('status-text');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    const url = tab.url || '';
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      dot.className = 'dot idle';
      text.textContent = 'YouTube — skipped (has its own resume)';
      return;
    }

    // Inject a quick check for <video> elements
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const videos = document.querySelectorAll('video');
        const active = [...videos].filter(v => !v.paused && !v.ended);
        return { total: videos.length, active: active.length };
      }
    });

    const info = results?.[0]?.result;
    if (!info) {
      dot.className = 'dot';
      text.textContent = 'Cannot access this page';
      return;
    }

    if (info.active > 0) {
      dot.className = 'dot active';
      text.textContent = `▶ Tracking — video is playing`;
    } else if (info.total > 0) {
      dot.className = 'dot idle';
      text.textContent = `${info.total} video(s) found — paused`;
    } else {
      dot.className = 'dot';
      text.textContent = 'No video detected on this page';
    }
  } catch {
    const dot = document.getElementById('status-dot');
    dot.className = 'dot';
    document.getElementById('status-text').textContent = 'Cannot access this page';
  }
}

// --- Clear all ---
document.getElementById('clear-all').addEventListener('click', () => {
  if (!confirm('Clear all saved video positions?')) return;
  chrome.storage.local.get(null, items => {
    const keys = Object.keys(items).filter(k => k.startsWith(STORAGE_PREFIX));
    chrome.storage.local.remove(keys, loadAndRender);
  });
});



// --- Init ---
loadAndRender();
updateStatus();
