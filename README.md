# 🎬 Video Resume

> **Never lose your place in a video again.**  
> A lightweight browser extension that automatically saves and restores your video position on any site — except YouTube, which already does this.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Works on Brave](https://img.shields.io/badge/Works%20on-Brave-orange?style=flat-square&logo=brave)
![Works on Chrome](https://img.shields.io/badge/Works%20on-Chrome-yellow?style=flat-square&logo=googlechrome)
![Works on Firefox](https://img.shields.io/badge/Works%20on-Firefox-red?style=flat-square&logo=firefox)

---

## ✨ Features

- ▶ **Auto-resumes** — jumps to where you left off when you revisit a page
- 💾 **Auto-saves** — silently saves your position every few seconds while watching
- 🏷 **Named entries** — shows the actual video/page title, not just the domain
- 🔔 **Toast notification** — subtle popup tells you when it resumed
- ✅ **Marks as done** — clears saved position when you finish a video
- 🚫 **YouTube excluded** — it already has resume, no need to duplicate it
- 🔒 **100% local** — no servers, no accounts, no tracking. Data stays on your device
- 📱 **Mobile bookmarklet** — works on Brave/Firefox mobile via a one-tap bookmark

---

## 🖥 Installation (Desktop)

### Brave / Chrome / Edge

1. [Download the latest release](../../releases/latest) and unzip it
2. Open `brave://extensions/` (or `chrome://extensions/`)
3. Enable **Developer mode** (toggle in the top-right)
4. Click **"Load unpacked"**
5. Select the unzipped `video-resume-extension` folder
6. The extension icon appears in your toolbar — you're done!

### Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **"Load Temporary Add-on"**
3. Select the `manifest.json` file inside the unzipped folder

> ⚠️ Firefox temporary add-ons are removed on restart. For a permanent install, the extension needs to be signed by Mozilla.

---

## 📱 Mobile

Brave mobile does not support extensions. For mobile use, we recommend:

- **[Kiwi Browser](https://play.google.com/store/apps/details?id=com.kiwibrowser.browser)** (Android) — Chromium-based, supports Chrome extensions directly. Go to `kiwi://extensions` → Developer mode → Load unpacked.
- **[Firefox for Android](https://play.google.com/store/apps/details?id=org.mozilla.firefox)** — supports extensions natively via Firefox Add-ons.

---

## 🗂 Popup

Click the extension icon to see all your saved videos:

| What you see | What it does |
|---|---|
| Video title | Page title at the time of saving |
| ⏱ timestamp / total | Saved position and total duration |
| Site · time ago | Domain and when you last watched |
| Click an entry | Opens that page in a new tab |
| Clear all | Wipes all saved positions |

---

## ⚙️ How It Works

```
Page loads
    └─> content.js injected (all sites except YouTube)
            └─> Scans for <video> elements
            └─> MutationObserver watches for dynamically added videos
                    └─> On video found:
                            ├─> Checks storage for saved time
                            ├─> If found → seeks video + shows toast
                            └─> Listens to timeupdate → saves every ~5s
                                    └─> On video ended → clears saved time
```

**Storage key:** `vr_` + full URL (origin + pathname + search params)  
**Storage engine:** `chrome.storage.local` — up to 500 entries, oldest pruned automatically

---

## 🔒 Privacy

- All data is stored **locally on your device** using `chrome.storage.local`
- Nothing is sent to any external server
- No analytics, no telemetry, no accounts
- Clear all data anytime from the popup or `brave://extensions/` → extension storage

---

## 🐛 Known Limitations

| Situation | Behaviour |
|---|---|
| Same URL, different videos | Only the most recent position is tracked (if the site never changes the URL between videos) |
| Videos inside iframes | Not tracked — the extension only sees top-level page videos |
| Custom video players | Most work; some heavily obfuscated players may not expose a standard `<video>` element |
| Mobile | Requires the manual bookmarklet — no automatic tracking |

---

## 🗂 File Structure

```
video-resume-extension/
├── manifest.json       # Extension config (Manifest V3)
├── content.js          # Injected into every page — tracks & restores video time
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic — renders saved entries, bookmarklet copy
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## 🛠 Development

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/video-resume-extension.git

# Load in Brave/Chrome
# Go to brave://extensions/ → Developer mode → Load unpacked → select the folder

# After making changes, click the refresh icon on the extension card
```

No build step, no dependencies, no npm. Pure vanilla JS.

---

## 📄 License

MIT — do whatever you want with it.
