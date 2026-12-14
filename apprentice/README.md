# apprentice — Auto Paint 自動繪畫

**English** · [中文](#中文)

The **Auto Paint 自動繪畫** button in inkField (in the *Art System Log* panel) lets a small model, the *apprentice*, paint a whole picture by itself. The apprentice was trained on Aluan's own inkField recordings. For every stroke it decides where to start, the shape, the brush, the pressure and the speed, and after every stroke whether to stop. The result is an ordinary inkField recording, which the engine then paints with ink, so you can save it, replay it or continue painting on it like any other recording.

- Open <https://ileivoivm.github.io/inkField/?_artist:1> and press **Auto Paint 自動繪畫**. It clears the current canvas.
- The model files (about 3.4 MB) are downloaded the first time you press the button.
- From code: `await window.inkfieldAutoPaint()` paints a picture; `await window.inkfieldAutoPaintGenerate()` returns the recording without touching the canvas.
- Every press gives a different picture. A picture takes about one to three minutes to finish.

## What is in this folder

Only what the button needs to run. No training code, no training logs and no source recordings.

| File | What it is |
|---|---|
| `auto-paint.js` | The button: loads the files below, lets the apprentice draw one picture, hands the recording to inkField |
| `hand.js`, `hand-weights.js` | The network that decides each stroke (model **19v**: the 19n weights, plus two rules that keep white and background-colour strokes where they can be seen) |
| `apprentice.js`, `duet.js`, `scene.js`, `seq.js`, `phase.js` | Stroke shapes and the earlier small networks the hand builds on |
| `long.js`, `long-weights.js` | Long strokes |
| `brush-net.js`, `brush.js`, `brush-lib.js` | Turns the strokes into an inkField recording; engine parameters for each brush |
| `auto.js`, `auto-data.js` | Paper sizes and the opening stroke |
| `ptex.js`, `c17.js`, `c18.js` | Tables that match palette, pressure, stroke length and speed to Aluan's habits |

The tables hold numbers taken from Aluan's training works: paper sizes, the first stroke of each work, brush parameters, pressure detail and palette statistics. They are not the recordings themselves.

One difference from the research pages: when a picture is drawn with pen pressure, the opening stroke is only borrowed from works whose first stroke had real pressure. Otherwise the opening stroke would be drawn at one fixed pressure.

How the model was built is told step by step in [Ink Flow (webgpu-inkfield)](https://github.com/ileivoivm/webgpu-inkfield).

---

## 中文

inkField 的 **Auto Paint 自動繪畫** 按鈕（在 *Art System Log* 面板）會讓一個小模型「學徒」自己畫完一整張。學徒是用阿亂自己的 inkField 錄影訓練的。每一筆它決定從哪裡開始、形狀、筆刷、壓力和速度，每畫完一筆再決定要不要停。結果是一份一般的 inkField 錄影，再由引擎用墨畫出來，所以可以像其他錄影一樣存檔、重播、接著畫。

- 打開 <https://ileivoivm.github.io/inkField/?_artist:1>，按 **Auto Paint 自動繪畫**。會清掉目前的畫布。
- 模型檔（約 3.4 MB）在第一次按按鈕時才下載。
- 用程式：`await window.inkfieldAutoPaint()` 畫一張；`await window.inkfieldAutoPaintGenerate()` 只回傳錄影，不動畫布。
- 每按一次畫出不同的一張。一張大約一到三分鐘畫完。

## 這個資料夾放了什麼

只放按鈕執行需要的東西。沒有訓練程式、訓練紀錄和原始錄影。

| 檔案 | 內容 |
|---|---|
| `auto-paint.js` | 按鈕：載入下面的檔案、讓學徒畫一張、把錄影交給 inkField |
| `hand.js`、`hand-weights.js` | 決定每一筆的網路（模型 **19v**：19n 的權重，加上讓白筆和背景色筆畫在看得見的地方的兩條規則） |
| `apprentice.js`、`duet.js`、`scene.js`、`seq.js`、`phase.js` | 筆形，和這隻手底下用到的幾個小網路 |
| `long.js`、`long-weights.js` | 長筆 |
| `brush-net.js`、`brush.js`、`brush-lib.js` | 把筆畫轉成 inkField 錄影；每種筆刷的引擎參數 |
| `auto.js`、`auto-data.js` | 紙的大小和第一筆 |
| `ptex.js`、`c17.js`、`c18.js` | 把調色盤、壓力、筆長、速度對到阿亂習慣的表 |

這些表裡有取自阿亂訓練作品的數字：紙的大小、每件作品的第一筆、筆刷參數、壓力細節、調色盤統計。不是錄影本身。

和研究頁面不同的一點：這一張有筆壓時，第一筆只從「第一筆本來就有筆壓」的作品借。不然第一筆會用同一個固定壓力畫完。

模型怎麼一步一步做出來的，寫在 [墨流（webgpu-inkfield）](https://github.com/ileivoivm/webgpu-inkfield)。
