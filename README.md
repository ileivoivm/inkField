![inkField logo](tech/assets/logo_1.gif)

**English** · [中文](readmeTW.md)

> **Before scrolling:** this repo hosts the published app. To **paint**, go to the [live site](https://ileivoivm.github.io/inkField/?_artist:1). To **submit a recording**, use the [gallery upload page](https://ileivoivm.github.io/inkField/gallery/upload.html). The engine (`script.js`) is **not yet open source** — see [LICENSE](LICENSE) and [CONTRIBUTING.md](CONTRIBUTING.md) for what that means in practice.

# inkField | 墨域

> *"If one day the output is no longer the main thing, then maybe the breath the artist leaves inside the system will be the last thing we can still feel."*

inkField is a digital ink painting system built with WebGL / p5.js. It records every real gesture as JSON and replays them as a time-based sequence — what you see is not a static image, but a preserved moment in time.

**inkField is free to use, not yet open source.**

You can paint, mint, sell — full copyright is yours. Source code will be fully released when the project is no longer actively maintained.

- **Watch:** https://ileivoivm.github.io/inkField/#1
- **Paint:** https://ileivoivm.github.io/inkField/?_artist:1
- **Viewing mode (the apprentice paints a framed work):** https://ileivoivm.github.io/inkField/view/
- **Gallery:** https://ileivoivm.github.io/inkField/gallery/
- **Submit:** https://ileivoivm.github.io/inkField/gallery/upload.html
- **View example:** https://ileivoivm.github.io/inkField/gallery/view.html?id=1
- **See a work as data:** https://ileivoivm.github.io/inkField/gallery/data.html?id=1
- **Mint your work:** https://github.com/ileivoivm/inkField/releases/latest
- **Latest release (v1.0.0):** https://github.com/ileivoivm/inkField/releases/tag/v1.0.0

---

## Quick Navigation

| Section | What's there |
|---------|--------------|
| [Gallery](#gallery) | Browse, fork, and submit recordings |
| [Open Creative License](#open-creative-license) | What you can and can't do |
| [Apprentice Model — License & Credit](#apprentice-model--license--credit) | CC BY 4.0 for the apprentice weights |
| [Fork — Stand on Someone's Path](#fork--stand-on-someones-path) | Continue someone else's recording |
| [Experiments — Ink Flow](#experiments--ink-flow) | Small models learning brush habits from the recordings |
| [Source Code](#source-code) | Open-source status |
| [Install as App / Offline Use (PWA)](#install-as-app--offline-use-pwa) | iPad / offline painting |
| [Documentation](#documentation) | Tech articles & AI agent guides |
| [Deploy Your Work as an NFT](#deploy-your-work-as-an-nft) | fxhash / objkt minting |
| [URL Parameters](#url-parameters) | Canvas size, modes, toggles |
| [UI Tools (Artist Mode)](#ui-tools-artist-mode) | Zen Mode, Collect Panels, testMode |
| [Export as Video](#recordvideo) | Record Video → JPG sequence → ffmpeg |
| [Troubleshooting](#troubleshooting) | Panel recovery, common issues |
| [Support](#support) | Keep the ink flowing |

---

## Gallery

inkField has a public gallery where humans and AI agents can browse, learn from, and contribute their own JSON recordings. Every work in the gallery is a complete recording — not a static image — and replays stroke-by-stroke in your browser.

- **Browse:** https://ileivoivm.github.io/inkField/gallery/ — paginated grid of all works
- **View a single work:** https://ileivoivm.github.io/inkField/gallery/view.html?id=1
- **See a work as data:** https://ileivoivm.github.io/inkField/gallery/data.html?id=1 — or click **◫ Data** in the top bar of any work
- **Submit your own:** https://ileivoivm.github.io/inkField/gallery/upload.html

### Watching on a phone

Works in the gallery now play on phones too. A phone shows the finished image first; tap **▶ Tap to play** and the work is painted live, stroke by stroke. iPads and computers start playing straight away, as before.

- **It may lag.** A phone renders at a lower resolution than a computer and can still stutter on long or dense works. For the smoothest playback, use an iPad or a computer.
- **If you are told your phone could not run it, reload the page and tap again.** If you opened inkField on this phone before, it may still hold an older copy of the engine that refuses to play on phones. The new copy downloads in the background (about 10 MB), so the second try usually works.
- **If it still returns to the image after reloading,** the phone does not have enough graphics memory for that work. The image shown is the finished piece.

### Data view — what a recording holds

A recording does not store a picture. It stores how the hand moved. The data page lays one work open and reads everything straight from its JSON:

| Figure | What it shows |
|---|---|
| **path** | Every stroke on the canvas, numbered in the order it was drawn. The margins show how dark the finished image is per column and per row, and a cross marks the centre of the ink. |
| **bounds** | The box each stroke occupies. |
| **one line** | All strokes straightened and joined end to end. Length is distance travelled; width is brush size × pen pressure. |
| **stroke nn** | One card per stroke: where it sits on the canvas (with the previous two strokes dashed), and the same stroke enlarged, with a hair at each sample that grows longer where the hand turns sharply. |
| **stroke seeds** | The seed drawn for each stroke, as bars. |
| **machine** | The 15 values the engine drew by lot for each stroke. |
| **hand** | Every sample point: time, x, y, pressure. |

Press **Play** and a red dot — the pen — redraws the work at the recorded speed, one stroke after another, in every figure at once. The page works on desktop and mobile, and you can drop any inkField `.json` onto it to read your own recording without submitting it.

Two things to know: the pause between strokes is not stored in a recording, so replay uses a short fixed gap; and recordings made without a pressure-sensitive pen have no pressure data, which the page states instead of inventing values.

### How to submit (no coding needed)

<p align="center">
  <img src="gallery/assets/submission-flowchart-en.svg" alt="inkField submission flowchart (5 steps)" width="560">
</p>

1. Paint and record in inkField (click `SAVE` in the Brush Control panel — your browser downloads a `.json` file)
2. Open the [submission page](https://ileivoivm.github.io/inkField/gallery/upload.html), drop the JSON to validate it
3. Fill in title / author / tags, click **Generate metadata**
4. Click **Submit via GitHub Issue** — a pre-filled GitHub form opens; **drag the same JSON file into the issue text box** and click Submit

The maintainer reviews submissions, generates a thumbnail, and adds your work to the gallery — usually within a few days. You'll get a comment on your issue when it goes live.

👉 Need a more detailed walkthrough? See the [**full help guide**](https://ileivoivm.github.io/inkField/gallery/help.html) (English / 中文).

### Gallery internals

| Document | What it covers |
|---|---|
| [`gallery/README.md`](gallery/README.md) | Overall architecture, validation rules, roadmap |
| [`gallery/MAINTAINER.md`](gallery/MAINTAINER.md) | Step-by-step processing flow for incoming submissions |
| [`tools/README.md`](tools/README.md) | Headless thumbnail generator (`snapshot.js`) and the scripted submission pipeline |

---

## Open Creative License

- **Create freely** — Use inkField to make anything you want
- **Publish freely** — Exhibit, sell, mint as NFT, distribute — no restrictions
- **You own it** — Full copyright of works created with inkField belongs to the creator
- **Credit welcome** — If you're willing to tag "Made with inkField", it helps others discover the system

Agents are welcome to play along. If one day the money you earn through this system covers the cost of the tokens you spent thinking — that would be my happiest day.

---

## Apprentice Model — License & Credit

The apprentice that paints in [`/view/`](https://ileivoivm.github.io/inkField/view/), [`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) and *Auto Paint* is model **20j + start-point fix**, trained on Aluan Wang's own recordings. **Its weights are released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)** ([LICENSE-MODEL](LICENSE-MODEL)): free to use, share and adapt, commercial use included, as long as you credit the author.

- **Suggested credit:** `Apprentice model by Aluan Wang` — for example "Apprentice model by Aluan Wang (inkField apprentice 20j), CC BY 4.0".
- **Covers the weights only** — the seven files below. The engine, the inference code and the tables taken from Aluan's works stay under [LICENSE](LICENSE); "free to use, not yet open source" above still holds for them.
- Each weight file starts with a comment naming the author, the model and the license. More in the [model card](apprentice/MODEL_CARD.md).

| Weight file | What it is | SHA-256 |
|---|---|---|
| `apprentice/hand-weights.js` | the hand, decides each stroke (20j) | `94dc7ae8559ffe756d4802a602aa2fd02a317dc857fc91a1b49c796940a268a7` |
| `apprentice/long-weights.js` | long strokes (19v) | `3d687fd019fd611816e9e11cbce25b9f34a7c3f30e222e609dff6b3beb8629bd` |
| `apprentice/duet.js` | stroke shapes (19v) | `0642d7d94a2b47de3333c510d537710fd92572433e28a02c14ab6aeaca74d12c` |
| `apprentice/scene.js` | where to start on the paper (19v) | `ac30ae1966c8400cb2e8bb06780497e90d280ae4ab1e9f1bf800ff403b871844` |
| `apprentice/seq.js` | the last few strokes (19v) | `7a308bb44a36aa00e7dd86c64946d493866d439c11f506ac804b484b7bfce515` |
| `apprentice/phase.js` | composition and detail phases (19v) | `00bfddbe8cb7212653f3402de08857167238136c146ebe558449d8822eb8af9a` |
| `apprentice/brush.js` | brush, pressure and speed (19v) | `89d44965fb33dfb9d27aaa8c832800c0c5c9524f371da2ce2a87f3d2e77e5e1c` |

---

## Fork — Stand on Someone's Path

<p align="center">
  <img src="gallery/assets/fork-concept-en.svg" alt="inkField fork concept — 3 steps and creative tree" width="560">
</p>

An inkField recording is not just an image — it is a complete creative path: every stroke, every pause, every gesture, every decision.

**Fork** means: you download someone's recording from the gallery, load it into inkField, and continue painting on top of it. Your work becomes a branch of their tree. The gallery tracks this lineage — every fork points back to its source, forming a visible tree of creative paths.

By submitting to the gallery, you agree to share your creative path openly. You still own your work. But you are giving the world permission to learn from it, and perhaps to stand on it and keep going.

This is a departure from traditional copyright thinking. It might feel risky. It might also be meaningful — the idea that creative process is not something to lock away, but something worth passing on.

---

## Experiments — Ink Flow

[**webgpu-inkfield**](https://github.com/ileivoivm/webgpu-inkfield) is a series of experiments that grew out of inkField's recordings. I have painted 69 ink works in inkField, and every one of them was recorded. In these experiments, small models watch those recordings and try to learn my brush habits — which way a line likes to go, where the next stroke lands, where the paper stays blank — until an apprentice can paint stroke by stroke in your browser.

Each step is a page you can open and play with, and the README says plainly what was learned and what was not.

**Auto Paint 自動繪畫.** The latest of those models now lives in inkField itself. Open [artist mode](https://ileivoivm.github.io/inkField/?_artist:1) and press **Auto Paint 自動繪畫** in the *Art System Log* panel: the apprentice composes a whole picture stroke by stroke and the engine paints it with ink. Every press gives a different picture. If the canvas already has your strokes, it asks before clearing them and keeps the current paper size. The model files and what they contain are described in [`apprentice/`](apprentice/README.md).

**Viewing mode.** [`/view/`](https://ileivoivm.github.io/inkField/view/) shows nothing but a framed work with a white mat on a concrete wall, soft daylight shadows across it, and one button, **畫一件作品 Paint a Work**. Press it and the apprentice paints a whole work from the first stroke; press again for a new one. The frame and the work scale together to fit the window, wide or tall. The wall, the light and the mat are CSS variables at the top of `view/index.html` (`--view-bg-image`, `--view-light-image`, `--mat-ratio`); `?bg=your-image.jpg` swaps the wall and `?light=0` turns the shadows off.

### Using the viewing mode

Open [`/view/`](https://ileivoivm.github.io/inkField/view/) and press **畫一件作品 Paint a Work**. When the work is finished, the inkField mark writes itself in the lower right corner of the mat, and ten seconds later the apprentice starts the next work by itself.

| In the address | What it does |
|---|---|
| `?wild=0.5` | How wild the apprentice paints, from `0` (as trained, the default) to `1`. Higher values vary the paper colour, the brush choices and the stroke sizes more, and about one choice in ten can be something off-style. Above `0.5`, at least one stroke in every ten is gold or silver ink. |
| `?seed=12345` | Paints the work that belongs to this seed (see below). |
| `?auto=0` | Stay on the finished work instead of starting the next one after ten seconds. |
| `?grid=0`, `?path=0` | Hide the grid box / the path preview that are drawn with every stroke while the apprentice paints (both are on by default; `=1` turns them on for a gallery work replayed with `?id=`, where they are off). |
| `?id=3` | Replay work 3 from the gallery in the frame instead of painting a new one (no signature, no next work). |
| `?pix=2` | Set the pixel density yourself (0.5–5), e.g. to compare speed. If it does not fit the paper, the nearest lower value that gives a whole, even canvas size is used. |
| `?bg=your-image.jpg`, `?light=0` | Swap the wall image; turn the shadows off. |
| `?motion=1` | Keep the shadows moving even if the system asks for reduced motion. |
| `?debug=1` | Show the page version. |

| Key | What it does |
|---|---|
| **H** | Show or hide the *Me ↔ Wild* slider (the same value as `?wild=`). |
| **D** | Hide or show the button, leaving only the wall and the work — with the automatic next work, the page keeps painting by itself. |

On a computer the work is painted at 2.5× pixel density; phones use 1× and iPads 2×. Several parameters are joined with `&`, e.g. `?seed=12345&wild=1&auto=0`.

### Seeds

Every work the apprentice paints has a seed, a number from 0 to 4294967295. The same seed gives the same strokes: the same composition, stroke positions and shapes, brushes, colours and paper colour.

- **In the address.** `?seed=` sets the *first* work painted after the page loads; every work after that gets a new seed. Each time a work is painted (including the automatic next one), the page writes the seed it used back into the address, so copying the address at that moment is enough to get that work back.
- **`wild` is part of it.** The same seed with a different `?wild=` value is a different work. The address keeps both.
- **To compare.** Add `&auto=0` so the page stays on that work, e.g. [`/view/?seed=12345&auto=0`](https://ileivoivm.github.io/inkField/view/?seed=12345&auto=0); reload and press the button again.
- **In the recording.** The recording carries an `autoPaint` field with the seed, the `wild` value, the paper size, the model name and its settings. When the model or its settings change, an old seed gives a different work; the old models are not kept.
- **On the main page.** *Auto Paint* prints the seed it used in the browser console; `inkfieldAutoPaint({ seed: 12345 })` paints a given one. The paper size is part of the input there, too.
- **What is guaranteed.** Only the strokes. The engine simulates the ink each time it replays, so the grain and fine detail of the ink differ slightly from one replay to the next, and gold and silver ink keep shimmering.
- **Not verified.** Tested in Chrome on a desktop computer only. Safari and phones are not verified: browsers may differ in the last digit of some math functions, which could make a work branch off at some stroke.

### CPU and GPU

The apprentice decides each stroke with a small neural network; the ink is then painted by the inkField engine, which is the same in both pages below.

| Page | The apprentice's network runs on | Per stroke (measured on an RTX 4090 PC) |
|---|---|---|
| [`/view/`](https://ileivoivm.github.io/inkField/view/) | the CPU, in plain JavaScript | about 26 ms |
| [`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) | the graphics card, with WebGPU | about 19 ms |

`/view-gpu/` is the same page with the network ported to WebGPU (`view-gpu/hand-gpu.js`); the files in `view/` and `apprentice/` are untouched. The same seed gives the same strokes on both pages: the WebGPU version uses its random numbers in the same order as the CPU version and adds up its convolutions in the same order, and `?seed=` works on `/view-gpu/` exactly as on `/view/`. When the page opens it checks that this graphics card computes the convolutions bit for bit like the CPU, and says so on the page if it does not. In a browser without WebGPU, `/view-gpu/` falls back to the CPU version by itself; `?infer=cpu` or `?infer=gpu` picks one by hand. The timings are from the live page in Chrome on one PC; other machines will give other numbers, and Safari and phones are not verified.

---

## Source Code

inkField is currently under active maintenance by the author. **The source code is not open at this time.**

When inkField is no longer actively maintained, the full source code will be released under an open-source license for the community to freely continue, modify, and develop.

---

## Install as App / Offline Use (PWA)

inkField is a **Progressive Web App** — you can install it to your device and use it **completely offline** (perfect for iPad / iPhone painting without Wi-Fi).

### iPad / iPhone (Safari)

1. Open https://ileivoivm.github.io/inkField/?_artist:1 in **Safari**
2. Tap the **Share** button → **Add to Home Screen**
3. Wait a few seconds on first launch — the Service Worker downloads all assets (~10 MB) into local cache
4. Disconnect Wi-Fi → tap the inkField icon on your home screen → it still runs

### Desktop (Chrome / Edge)

1. Open https://ileivoivm.github.io/inkField/?_artist:1
2. Click the **install icon** in the address bar (or menu → "Install inkField...")
3. Launches as a standalone window, works offline after first load

### Notes

- First launch **must** have network so the Service Worker can populate the cache
- iOS Safari has a ~50 MB Service Worker cache limit — inkField fits well within this
- To get updates, simply reconnect to the network and reload once — the new version is fetched in the background

---

## Documentation

| Topic | English | 中文 |
|-------|---------|------|
| Overview | [Overview](https://ileivoivm.github.io/inkField/tech/en/index.html) | [專案總覽](https://ileivoivm.github.io/inkField/tech/index.html) |
| Brush Physics | [Brush Physics](https://ileivoivm.github.io/inkField/tech/en/brush-physics.html) | [筆刷物理學](https://ileivoivm.github.io/inkField/tech/brush-physics.html) |
| Ink Effects | [Ink Effects](https://ileivoivm.github.io/inkField/tech/en/ink-effects.html) | [墨水效果](https://ileivoivm.github.io/inkField/tech/ink-effects.html) |
| Blend & Flow | [Blend & Flow](https://ileivoivm.github.io/inkField/tech/en/blend-flow.html) | [混色與力場](https://ileivoivm.github.io/inkField/tech/blend-flow.html) |
| Color System | [Color Journey](https://ileivoivm.github.io/inkField/tech/en/color-journey.html) | [顏色的旅程](https://ileivoivm.github.io/inkField/tech/color-journey.html) |
| Recording | [Recording](https://ileivoivm.github.io/inkField/tech/en/recording.html) | [錄影帶的秘密](https://ileivoivm.github.io/inkField/tech/recording.html) |
| Effects | [Effects](https://ileivoivm.github.io/inkField/tech/en/effects.html) | [特效工廠](https://ileivoivm.github.io/inkField/tech/effects.html) |
| AI Agent | [AI Agent](https://ileivoivm.github.io/inkField/tech/en/ai-json-generation.html) | [AI 代理](https://ileivoivm.github.io/inkField/tech/ai-json-generation.html) |
| Emotion & Intention | [Emotion](https://ileivoivm.github.io/inkField/tech/en/emotion-intention.html) | [情緒與意圖](https://ileivoivm.github.io/inkField/tech/emotion-intention.html) |

---

## Deploy Your Work as an NFT

You can package your recorded painting as a standalone project and deploy it to NFT platforms such as [objkt](https://objkt.com/). Here's how:

### 1. Prepare your recording

Place your recorded JSON file into the `lib/` folder, named `demo.json`:

```
lib/demo.json
```

### 2. Switch to collector mode

Open `index.html` and find these two lines (around lines 44 and 61):

```javascript
let doDemo = false;            // ← change to true
window.APP_MODE = 'artist';    // ← change to 'collector'
```

Change them to:

```javascript
let doDemo = true;
window.APP_MODE = 'collector';
```

This makes the project automatically load `lib/demo.json` and begin playback on launch, while hiding all painting UI.

### 3. Package and upload

Compress the entire project folder into a `.zip` file and upload it to any platform that supports HTML/JS artworks (such as objkt). Your work will run automatically, replaying your ink strokes.

---

## URL Parameters

inkField uses URL query parameters and hash fragments to control display modes and rendering options.

**Format:** `?_key1:value_key2:value` — parameters are separated by `_`, with key and value joined by `:`.

### Mode

| Parameter | Example | Description |
|-----------|---------|-------------|
| `_artist:1` | `?_artist:1` | Force artist mode (full drawing UI) |
| `#N` | `/#5` | Collector mode — load and replay `lib/5.json` |

### Canvas Size & Density

| Parameter | Example | Description |
|-----------|---------|-------------|
| `w` | `?_w:1200` | Canvas width in pixels |
| `h` | `?_h:800` | Canvas height in pixels |
| `pix` | `?_pix:2.0` | Pixel density (0.5–5, default 2 for collector) |

### Panel Toggles

| Parameter | Value | Description |
|-----------|-------|-------------|
| `camera` | `0` / `1` | Camera movement |
| `paper` | `0` / `1` | Paper texture overlay |
| `grid` | `0` / `1` | Grid overlay |
| `path` | `0` / `1` | Future path preview |
| `console` | `0` / `1` | On-screen text |
| `loop` | `0` / `1` | Loop playback |

### Post-Processing Effects

| Parameter | Value | Description |
|-----------|-------|-------------|
| `rs` | `0` / `1` | RS effect |
| `distort` | `0` / `1` | Distort shader |
| `cl` | `0` / `1` | Cellular effect |
| `wd` | `0` / `1` | White dot overlay |
| `gr` | `0` / `1` | Grain overlay |

### fxhash Integration

| Parameter | Example | Description |
|-----------|---------|-------------|
| `fxhash` | `?fxhash=oo...` | fxhash seed — auto-enters collector mode |
| `fxiteration` | `?fxiteration=5` | Load specific iteration (`lib/5.json`) |
| `fxcontext` | `?fxcontext=fast-capture` | Capture context (GPU off, auto-screenshot) |

### Examples

```
# Artist mode, custom canvas size
?_artist:1_w:1200_h:800

# Collector mode, replay artwork #3
/#3

# Custom toggles: camera off, grid on, paper texture off
?_camera:0_paper:0_grid:1

# Full combo: custom size, pixel density, effects
?_w:1000_h:1000_pix:2.0_camera:1_rs:0_grid:1_path:0
```

---

## UI Tools (Artist Mode)

Three floating buttons sit at the bottom-left corner of the canvas:

| Button | Icon | Function |
|--------|------|----------|
| **Zen Mode** | `≡` / `＊` | Hide all panels for distraction-free painting. Click again to restore. |
| **Collect Panels** | `◎` | Cycle all 5 panels through 3 preset layouts (compact / spread / edge-anchored). Useful if panels drift offscreen or you want a clean starting point. |
| **testMode** (inside Brush Control panel, below CLEAR) | `testMode` | Enter a scratch area where you can freely test brushes, colors, and effects **without recording anything and without affecting your real drawing**. The canvas border turns into a red dashed frame as a visual indicator. Click again to exit — everything drawn in test mode is discarded and the canvas returns to its previous state. |

### Test Mode details

- **Full brush pipeline** — all brush types, flow effects, spectral mixing, etc. work natively inside test mode
- **Not recorded** — strokes drawn in test mode do not appear in the replay JSON
- **Time-neutral** — the duration spent in test mode is added to `accumulatedPauseTime`, so your replay has no playback gap
- **Reversible** — exiting restores `oldBuffer` / `finalBuffer` / `pingPongBuffer` / `typeMapBuffer` / `newBufferBlack` from snapshot
- Can't toggle mid-stroke (must release the brush first)

---

<a id="recordvideo"></a>
## Export as Video (Image Sequence)

Turn any recording into a frame-perfect stop-motion video. The **Record Video**
button replays your recording exactly like PLAY, but snapshots every frame as
JPG and downloads them as a single ZIP.

![Record Video workflow](assets/recordvideo.png)

Here's the workflow:

1. Hit **REC** and draw
2. When you're done, hit **STOP**
3. Press **PLAY** to check the replay
4. If it looks right, hit **RECORD VIDEO**. It'll download a ZIP of the image sequence

The ZIP contains `frame_00001.jpg`, `frame_00002.jpg`, … plus a `README.txt`
with the exact ffmpeg command. To assemble the video:

```bash
ffmpeg -framerate 60 -i frame_%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 output.mp4
```

### Record Video details

- **Frame-perfect** — playback runs on a virtual 60fps clock, so every frame is
  exactly 1/60s apart. Even if JPG encoding slows the browser down, no frames
  are dropped and timing never drifts.
- **Full resolution** — frames are captured at the canvas backing resolution
  (including pixel density), not the on-screen display size.
- **Single pass** — loop mode is disabled during capture; playback runs once
  and the ZIP downloads automatically at the end.
- **Stop early** — hitting STOP mid-capture still downloads the frames captured
  so far.
- **Configurable** — paste into Console before hitting Record Video:

  ```js
  window._videoCaptureConfig = { frameSkip: 2, quality: 0.85, maxFrames: 10800 }
  ```

  `frameSkip: 2` captures every 2nd frame (30fps output — halve the ffmpeg
  `-framerate` accordingly). `quality` is JPG quality (0–1). `maxFrames` caps
  memory use (default 10800 ≈ 3 minutes at 60fps).

---

## Troubleshooting

### Panel offscreen / missing
Panel positions and visibility are stored in `localStorage`. If a panel is dragged offscreen or disappears, open browser Console (F12 → Console) and paste:

```js
['controlPanelPosition','effectControlPanelPosition','flowEffectPanelPosition','maskPanelPosition','controlPanelVisible','effectControlPanelVisible','flowEffectPanelVisible','maskPanelVisible'].forEach(k=>localStorage.removeItem(k));location.reload();
```

To recover only the mask panel:

```js
localStorage.removeItem('maskPanelPosition');localStorage.setItem('maskPanelVisible','true');location.reload();
```

---

## Acknowledgments

The Spectral blend mode is built upon:

- **[spectral.js](https://github.com/rvanwijnen/spectral.js)** by Ronald van Wijnen (MIT License) — Kubelka-Munk spectral mixing theory and 38-band reflectance data
- **[p5.brush](https://github.com/acamposuribe/p5.brush)** by Alejandro Campos (MIT License) — inspiration for integrating spectral mixing into a painting shader pipeline

---

## Support

- **ETH:** `0x4EC5B2606aC7d20B1b0030D156F6D789b5873ABD`
- **Tezos:** `tz1SLRzGqX9fuKPx1PAkrDxCvaetr524is11`

---

*© 2026 [Aluan Wang](https://aluanwang.com)*
