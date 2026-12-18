# apprentice — Auto Paint 自動繪畫

**English** · [中文](#中文)

The **Auto Paint 自動繪畫** button in inkField (in the *Art System Log* panel) lets a small model, the *apprentice*, paint a whole picture by itself. The apprentice was trained on Aluan's own inkField recordings. For every stroke it decides where to start, the shape, the brush, the pressure and the speed, and after every stroke whether to stop. The result is an ordinary inkField recording, which the engine then paints with ink, so you can save it, replay it or continue painting on it like any other recording.

- Open <https://ileivoivm.github.io/inkField/?_artist:1> and press **Auto Paint 自動繪畫**.
- On an empty canvas the apprentice picks the paper size; if it differs from the current one, the page reloads before painting.
- If the canvas already has strokes you drew, it asks first, then paints a new picture on the same paper without reloading.
- The model files (about 3.4 MB) are downloaded the first time you press the button.
- From code: `await window.inkfieldAutoPaint()` paints a picture (`{ keepSize: true }` keeps the current paper, `{ confirm: false }` skips the question); `await window.inkfieldAutoPaintGenerate()` returns the recording without touching the canvas.
- Every press gives a different picture. A picture takes about one to three minutes to finish.

## What is in this folder

Only what the button needs to run. No training code, no training logs and no source recordings.

| File | What it is |
|---|---|
| `auto-paint.js` | The button: loads the files below, lets the apprentice draw one picture, hands the recording to inkField |
| `hand.js`, `hand-weights.js` | The network that decides each stroke (model **20j**: the 20j weights, plus two rules that keep white and background-colour strokes where they can be seen; since 2026-12-16 start points are no longer bunched up next to the last stroke, and ink strokes start less often on untouched paper) |
| `apprentice.js`, `duet.js`, `scene.js`, `seq.js`, `phase.js` | Stroke shapes and the earlier small networks the hand builds on |
| `long.js`, `long-weights.js` | Long strokes |
| `brush-net.js`, `brush.js`, `brush-lib.js` | Turns the strokes into an inkField recording; engine parameters for each brush |
| `auto.js`, `auto-data.js` | Paper sizes and the opening stroke |
| `ptex.js`, `c17.js`, `c18.js` | Tables that match palette, pressure, stroke length and speed to Aluan's habits |

The tables hold numbers taken from Aluan's training works: paper sizes, the first stroke of each work, brush parameters, pressure detail and palette statistics. They are not the recordings themselves.

Two differences from the research pages. The paper size can be given from outside (to keep the current canvas). And when a picture is drawn with pen pressure, the opening stroke is only borrowed from works whose first stroke had real pressure. Otherwise the opening stroke would be drawn at one fixed pressure.

The model weights (the seven files listed in [MODEL_CARD.md](MODEL_CARD.md)) are released under CC BY 4.0, credit: "Apprentice model by Aluan Wang"; see [LICENSE-MODEL](../LICENSE-MODEL).

How the model was built is told step by step in [Ink Flow (webgpu-inkfield)](https://github.com/ileivoivm/webgpu-inkfield).

---

## 中文

inkField 的 **Auto Paint 自動繪畫** 按鈕（在 *Art System Log* 面板）會讓一個小模型「學徒」自己畫完一整張。學徒是用阿亂自己的 inkField 錄影訓練的。每一筆它決定從哪裡開始、形狀、筆刷、壓力和速度，每畫完一筆再決定要不要停。結果是一份一般的 inkField 錄影，再由引擎用墨畫出來，所以可以像其他錄影一樣存檔、重播、接著畫。

- 打開 <https://ileivoivm.github.io/inkField/?_artist:1>，按 **Auto Paint 自動繪畫**。
- 空白畫布：學徒自己挑紙的大小；和目前不同時，頁面會重新載入再開始畫。
- 畫布上已經有你畫的筆：先問一次，然後在同一張紙上畫新的一張，不重新載入。
- 模型檔（約 3.4 MB）在第一次按按鈕時才下載。
- 用程式：`await window.inkfieldAutoPaint()` 畫一張（`{ keepSize: true }` 沿用目前的紙，`{ confirm: false }` 不問）；`await window.inkfieldAutoPaintGenerate()` 只回傳錄影，不動畫布。
- 每按一次畫出不同的一張。一張大約一到三分鐘畫完。

## 這個資料夾放了什麼

只放按鈕執行需要的東西。沒有訓練程式、訓練紀錄和原始錄影。

| 檔案 | 內容 |
|---|---|
| `auto-paint.js` | 按鈕：載入下面的檔案、讓學徒畫一張、把錄影交給 inkField |
| `hand.js`、`hand-weights.js` | 決定每一筆的網路（模型 **20j**：20j 的權重，加上讓白筆和背景色筆畫在看得見的地方的兩條規則；2026-12-16 起下一筆的起點不再貼著上一筆，墨筆的起點少落在還沒有筆走過的地方） |
| `apprentice.js`、`duet.js`、`scene.js`、`seq.js`、`phase.js` | 筆形，和這隻手底下用到的幾個小網路 |
| `long.js`、`long-weights.js` | 長筆 |
| `brush-net.js`、`brush.js`、`brush-lib.js` | 把筆畫轉成 inkField 錄影；每種筆刷的引擎參數 |
| `auto.js`、`auto-data.js` | 紙的大小和第一筆 |
| `ptex.js`、`c17.js`、`c18.js` | 把調色盤、壓力、筆長、速度對到阿亂習慣的表 |

這些表裡有取自阿亂訓練作品的數字：紙的大小、每件作品的第一筆、筆刷參數、壓力細節、調色盤統計。不是錄影本身。

和研究頁面不同的兩點：紙的大小可以由外面指定（用來沿用目前的畫布）；這一張有筆壓時，第一筆只從「第一筆本來就有筆壓」的作品借。不然第一筆會用同一個固定壓力畫完。

模型權重（[MODEL_CARD.md](MODEL_CARD.md) 列出的七個檔）以 CC BY 4.0 授權，署名「Apprentice model by Aluan Wang」；見 [LICENSE-MODEL](../LICENSE-MODEL)。

模型怎麼一步一步做出來的，寫在 [墨流（webgpu-inkfield）](https://github.com/ileivoivm/webgpu-inkfield)。

---

## Draw Along 陪畫

Under Auto Paint there are two more buttons. With **Draw Along 陪畫** you paint together with the apprentice: you draw a stroke, it looks at the strokes on the paper and answers with one of its own.

- Press **Draw Along 陪畫** (it turns green). If inkField is not recording, it starts recording: the apprentice reads the strokes from the recording.
- Draw a stroke. When you lift the pen, the apprentice thinks for a moment and draws one stroke. Then it is your turn again.
- **Its Turn 換學徒畫** makes it draw a stroke right away, also on empty paper.
- While it draws, the canvas does not take your pen. Afterwards the Brush Control panel shows the brush of its stroke (brush mode, size, ink effect, blend mode, colour), and your next stroke goes on with that brush until you pick another. The panel switches (Paper, Grid, Loop…) stay as you left them.
- It sees the strokes in the recording since the last Clear (the Clear button or the Space key). A picture that was just played (Auto Paint, Play, Load Json) or a recording you just stopped becomes the start of the new recording, so it sees those strokes too. Strokes drawn while nothing was recording stay on the paper, but it cannot see them; the line under the buttons says so.
- **Stop** saves the recording as usual, the apprentice's strokes included (their `mp` event has `"author": "ghost"`).
- Press Draw Along again to turn it off; recording goes on. If you stop recording, Draw Along turns itself off at your next stroke.
- It uses the same model files as Auto Paint (model **20j**); the button itself is `draw-along.js` in this folder.
- From code: `await window.inkfieldDrawAlong.on()`, `.off()`, `await window.inkfieldDrawAlong.turn()` (one stroke now), `window.inkfieldDrawAlong.state()`.
- When an Auto Paint picture has finished, the Brush Control panel likewise shows the brush of its last stroke.

### 中文

Auto Paint 下面還有兩顆按鈕。**Draw Along 陪畫** 讓你和學徒一起畫：你畫一筆，學徒看紙上已經有的筆，接著畫一筆。

- 按 **Draw Along 陪畫**（按鈕變綠）。inkField 沒在錄影的話會自動開始錄影：學徒是從錄影裡讀筆的。
- 畫一筆。筆一放開，學徒想一下，畫一筆，再換你。
- **Its Turn 換學徒畫**：馬上換學徒畫一筆，空白的紙也可以。
- 學徒畫的時候，畫布不接你的筆。畫完之後，Brush Control 面板會顯示它這一筆用的筆（筆刷、大小、墨效、混色、顏色），你下一筆也接著用這支筆，想換隨時再按。面板開關（Paper、Grid、Loop…）維持原樣。
- 學徒看得到的是錄影裡、上一次清除（Clear 按鈕或空白鍵）之後的筆。剛播完的一張（Auto Paint、Play、Load Json）或剛按 Stop 的錄影，會變成新錄影的開頭，所以那些筆它也看得到。沒在錄影時畫的筆留在紙上，但學徒看不到；按鈕下面那行字會提醒。
- 按 **Stop** 照常存檔，學徒的筆也在裡面（它們的 `mp` 事件有 `"author": "ghost"`）。
- 再按一次 Draw Along 就關掉，錄影繼續。錄影停了的話，你下一筆畫下去時陪畫會自己關掉。
- 用的是和 Auto Paint 同一組模型檔（模型 **20j**）；按鈕本身是這個資料夾的 `draw-along.js`。
- 用程式：`await window.inkfieldDrawAlong.on()`、`.off()`、`await window.inkfieldDrawAlong.turn()`（現在畫一筆）、`window.inkfieldDrawAlong.state()`。
- Auto Paint 畫完一整張之後，Brush Control 面板也一樣會顯示它最後一筆用的筆。
