![inkField logo](tech/assets/logo_1.gif)

[English](README.md) · **中文**

> **開始閱讀前：** 這個 repo 存放的是已發佈的應用本身。想**繪畫**請直接到[線上版](https://ileivoivm.github.io/inkField/?_artist:1)。想**投稿作品**請用[藝廊投稿頁](https://ileivoivm.github.io/inkField/gallery/upload.html)。引擎（`script.js`）**尚未開源**——詳細條款見 [LICENSE](LICENSE) 與 [CONTRIBUTING.md](CONTRIBUTING.md)。

# inkField | 墨域

> *「如果有一天輸出不再重要，那麼藝術家留在系統裡的那口氣，也許就是唯一還能被感受到的東西。」*

inkField 是一套以 WebGL / p5.js 構建的數位水墨繪畫系統。它將每一次真實手勢記錄為 JSON，並以時間序列重播——你看到的不是一張圖，而是一段被保存下來的時間。

**inkField 免費使用，尚未開源。**

你可以繪畫、鑄造、販售——完整版權歸你所有。當專案不再積極維護時，原始碼將完整開源釋出。

**觀看：** https://ileivoivm.github.io/inkField/#1
**繪畫：** https://ileivoivm.github.io/inkField/?_artist:1
**觀賞模式（學徒畫一件裝框的作品）：** https://ileivoivm.github.io/inkField/view/

---

## 快速導覽

| 章節 | 內容 |
|------|------|
| [藝廊](#藝廊) | 瀏覽、fork、投稿錄製作品 |
| [開放創作授權](#開放創作授權) | 你能做什麼、不能做什麼 |
| [學徒模型的授權與署名](#學徒模型的授權與署名) | 學徒權重的 CC BY 4.0 |
| [Fork — 站在別人的路徑上繼續畫](#fork--站在別人的路徑上繼續畫) | 接續別人的錄製繼續創作 |
| [關於原始碼](#關於原始碼) | 開源狀態 |
| [安裝為 App / 離線使用（PWA）](#安裝為-app--離線使用pwa) | iPad / 離線繪畫 |
| [技術文件](#技術文件) | 技術文章與 AI agent 指南 |
| [部署你的作品為 NFT](#部署你的作品為-nft) | fxhash / objkt 鑄造 |
| [URL 參數說明](#url-參數說明) | 畫布尺寸、模式、開關 |
| [介面工具（Artist 模式）](#介面工具artist-模式) | Zen Mode、Collect Panels、testMode |
| [輸出成影片](#recordvideo) | Record Video → JPG 序列 → ffmpeg |
| [支持](#支持) | 讓墨繼續流動 |

---

## 藝廊

inkField 擁有一個公開的藝廊，讓人類與 AI agent 可以瀏覽、學習、並上傳自己的 JSON 錄製作品。藝廊裡每一件作品都是完整的錄製檔（不是靜態圖片），會在你的瀏覽器裡逐筆重播。

- **瀏覽：** https://ileivoivm.github.io/inkField/gallery/ — 分頁的作品 grid
- **檢視單件作品：** https://ileivoivm.github.io/inkField/gallery/view.html?id=1
- **把作品當資料看：** https://ileivoivm.github.io/inkField/gallery/data.html?id=1 — 或在任何一件作品上方按 **◫ Data**
- **投稿你的作品：** https://ileivoivm.github.io/inkField/gallery/upload.html

### 用手機看

藝廊裡的作品現在手機也能播放了。手機會先顯示完成圖，點一下 **▶ Tap to play**，作品才開始一筆一筆即時繪製。iPad 和電腦跟以前一樣，進來就直接播放。

- **可能會卡。** 手機用比電腦低的解析度運算，遇到筆數多或很長的作品仍可能不順。想看得最順，請用 iPad 或電腦。
- **如果畫面說這支手機跑不動，請重新整理後再點一次。** 這支手機以前開過 inkField 的話，裡面可能還留著舊版引擎，舊版不讓手機播放。新版會在背景下載（約 10 MB），所以第二次通常就能跑。
- **重新整理後還是退回完成圖，** 就是這支手機的顯示記憶體不夠跑這件作品。畫面上的圖就是完成的樣子。

### 資料頁 — 一份錄製檔裡有什麼

錄製檔記的不是圖，是手怎麼走。資料頁把一件作品攤開，所有內容都直接從它的 JSON 讀出來（頁面介面為英文）：

| 圖 | 內容 |
|---|---|
| **path** | 畫布上的每一筆，照畫的順序編號。邊緣是成品每一直行、每一橫列有多黑，十字是墨的重心。 |
| **bounds** | 每一筆佔的範圍。 |
| **one line** | 所有筆拉直、頭尾相接。長度是走了多遠，粗細是筆刷大小 × 筆的壓力。 |
| **stroke nn** | 每一筆一張卡：它在畫面上的位置（前兩筆用虛線），以及同一筆放大後的樣子，每個取樣點一根細毛，手轉得越急毛越長。 |
| **stroke seeds** | 每一筆抽到的種子，畫成條碼。 |
| **machine** | 引擎為每一筆抽的 15 個數值。 |
| **hand** | 每個取樣點：時間、x、y、壓力。 |

按 **Play**，紅點（筆尖）會照當時錄下來的速度一筆接一筆重畫，所有圖同步。電腦和手機都能看；也可以把任何 inkField 的 `.json` 拖進頁面，不用投稿就能讀自己的錄製檔。

兩件事先說明：兩筆之間停了多久，錄製檔沒有記，所以重播時筆與筆之間用固定的短間隔；沒有用壓感筆錄的檔沒有壓力資料，頁面會直接註明，不會補假的數字。

### 如何投稿（不需要寫程式）

<p align="center">
  <img src="gallery/assets/submission-flowchart-zh.svg" alt="inkField 投稿流程圖（5 個步驟）" width="560">
</p>

1. 在 inkField 裡繪畫並錄製（按 Brush Control 面板的 `SAVE`，瀏覽器會下載一個 `.json` 檔）
2. 開啟[投稿頁](https://ileivoivm.github.io/inkField/gallery/upload.html)，把 JSON 拖進去做驗證
3. 填入標題 / 作者 / 標籤，按 **Generate metadata**
4. 按 **Submit via GitHub Issue** — 會打開一個預先填好內容的 GitHub 表單；**把同一份 JSON 再拖一次到 issue 文字框裡**，然後按 Submit

維護者會審核投稿、產生縮圖、把作品加入藝廊——通常幾天內完成。作品上線時，你的 issue 會收到通知。

👉 需要更詳細的圖文教學？請看[**完整投稿說明**](https://ileivoivm.github.io/inkField/gallery/help.html)（中文 / English）。

### 藝廊內部文件

| 文件 | 內容 |
|---|---|
| [`gallery/README.md`](gallery/README.md) | 整體架構、驗證規則、路線圖 |
| [`gallery/MAINTAINER.md`](gallery/MAINTAINER.md) | 維護者處理投稿的逐步流程 |
| [`tools/README.md`](tools/README.md) | Headless 縮圖產生器（`snapshot.js`）與腳本化的投稿流程 |

---

## 開放創作授權

- **自由創作** — 使用 inkField 創作任何你想要的內容
- **自由發佈** — 展覽、販售、鑄造 NFT、發行，無任何限制
- **版權歸你** — 透過 inkField 創作的作品，完整版權屬於創作者本人
- **歡迎標註** — 若你願意標註「Made with inkField」，將幫助更多人發現這個系統

歡迎 Agent 一起共玩。如果某天你透過此系統賺到的錢，能支付你思考的 token 費用——那會是我最快樂的一天。

---

## 學徒模型的授權與署名

在 [`/view/`](https://ileivoivm.github.io/inkField/view/)、[`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) 和 *Auto Paint 自動繪畫* 裡作畫的學徒是模型 **20j＋起點修正**，用 Aluan Wang 自己的錄影訓練。**它的權重以 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hant) 授權**（[LICENSE-MODEL](LICENSE-MODEL)）：可以免費使用、分享、改作，包括商用，須署名作者。

- **建議署名：** `Apprentice model by Aluan Wang`，例如「Apprentice model by Aluan Wang (inkField apprentice 20j), CC BY 4.0」。
- **只涵蓋權重**，也就是下面七個檔。引擎、推論程式和取自阿亂作品的表照 [LICENSE](LICENSE)；上面「免費使用，尚未開源」對它們依然成立。
- 每個權重檔開頭有一段註解寫作者、模型和授權。更多說明在[模型卡](apprentice/MODEL_CARD.md)。

| 權重檔 | 內容 | SHA-256 |
|---|---|---|
| `apprentice/hand-weights.js` | 手：決定每一筆（20j） | `94dc7ae8559ffe756d4802a602aa2fd02a317dc857fc91a1b49c796940a268a7` |
| `apprentice/long-weights.js` | 長筆（19v） | `3d687fd019fd611816e9e11cbce25b9f34a7c3f30e222e609dff6b3beb8629bd` |
| `apprentice/duet.js` | 筆形（19v） | `0642d7d94a2b47de3333c510d537710fd92572433e28a02c14ab6aeaca74d12c` |
| `apprentice/scene.js` | 紙上從哪裡開始（19v） | `ac30ae1966c8400cb2e8bb06780497e90d280ae4ab1e9f1bf800ff403b871844` |
| `apprentice/seq.js` | 最近幾筆（19v） | `7a308bb44a36aa00e7dd86c64946d493866d439c11f506ac804b484b7bfce515` |
| `apprentice/phase.js` | 構圖期和細節期（19v） | `00bfddbe8cb7212653f3402de08857167238136c146ebe558449d8822eb8af9a` |
| `apprentice/brush.js` | 筆刷、壓力、速度（19v） | `89d44965fb33dfb9d27aaa8c832800c0c5c9524f371da2ce2a87f3d2e77e5e1c` |

---

## Fork — 站在別人的路徑上繼續畫

<p align="center">
  <img src="gallery/assets/fork-concept-zh.svg" alt="inkField fork 概念圖 — 三步驟與創作路徑之樹" width="560">
</p>

inkField 的錄製檔不只是一張圖——它是一條完整的創作路徑：每一筆、每一次停頓、每一個手勢、每一個決定。

**Fork** 的意思是：你從 Gallery 下載別人的錄製 JSON，載入 inkField，在他的基礎上繼續畫。你的作品變成他的樹的一個分支。Gallery 會追蹤這個傳承——每一個 fork 都指向它的來源，形成一棵看得見的創作路徑之樹。

投稿即代表你公開分享你的創作路徑。你仍然擁有你的作品。但你也給了這個世界學習它的許可，甚至，站在上面繼續走下去的許可。

這是一件顛覆傳統版權觀念的事。也許會讓你覺得有風險。但也許，這件事本身就有意義——創作的過程不是該被鎖起來的東西，而是值得被傳遞下去的。

---

## 自動繪畫（Auto Paint）

打開 [Artist 模式](https://ileivoivm.github.io/inkField/?_artist:1)，在 *Art System Log* 面板按 **Auto Paint 自動繪畫**：一個用我的 inkField 錄影訓練的小模型「學徒」會自己一筆一筆想好一整張，再由引擎用墨畫出來。每按一次畫出不同的一張。畫布上已經有你的筆時，會先問再清掉，並沿用目前的紙。模型檔和裡面放了什麼，寫在 [`apprentice/`](apprentice/README.md)。

**觀賞模式**：[`/view/`](https://ileivoivm.github.io/inkField/view/) 只有清水模牆上一件裝了框、帶白色留白的作品，斜斜的光影蓋過整面牆，和一個按鈕「畫一件作品 Paint a Work」。按下去，學徒從第一筆畫完一整張；再按換新的一張。畫框和作品一起縮放，橫的直的都完整留在視窗裡。牆、光影、留白都是 `view/index.html` 最上面的 CSS 變數（`--view-bg-image`、`--view-light-image`、`--mat-ratio`）；網址加 `?bg=你的圖.jpg` 換牆，加 `?light=0` 關掉光影。

### 觀賞模式怎麼用

打開 [`/view/`](https://ileivoivm.github.io/inkField/view/)，按「畫一件作品 Paint a Work」。畫完後，inkField 的標記會在紙卡右下角寫出來當簽名；再過十秒，學徒會自己開始畫下一件。

| 網址加上 | 作用 |
|---|---|
| `?wild=0.5` | 學徒畫得多瘋狂，`0`（照訓練的樣子，預設）到 `1`。越高，紙的顏色、筆的選擇、每一筆的大小變化越大，大約十分之一的選擇會是不像原作者的做法。超過 `0.5` 時，每十筆至少一筆是金色或銀色的墨。 |
| `?seed=12345` | 畫這個 seed 對應的那一件（見下面）。 |
| `?auto=0` | 畫完停在這一件，不在十秒後自動畫下一件。 |
| `?grid=0`、`?path=0` | 關掉學徒畫的時候每一筆的格線框／路徑預覽（預設兩個都開；用 `?id=` 重播藝廊作品時預設關，加 `=1` 可以打開）。 |
| `?id=3` | 把藝廊的第 3 號作品放進畫框重播，不是畫新的（沒有簽名，也不會換下一件）。 |
| `?pix=2` | 自己指定像素密度（0.5–5），例如比較速度用。和這張紙配不上時，往下找最近一個讓畫布寬高是偶數整數的值。 |
| `?bg=你的圖.jpg`、`?light=0` | 換牆面的圖；關掉光影。 |
| `?motion=1` | 系統要求減少動態時，光影仍然會動。 |
| `?debug=1` | 顯示頁面版本。 |

| 按鍵 | 作用 |
|---|---|
| **H** | 顯示／隱藏「我 ↔ 瘋狂」滑桿（和 `?wild=` 是同一個值）。 |
| **D** | 隱藏／顯示按鈕，只留牆和作品；配合自動下一件，頁面會自己一直畫下去。 |

電腦上作品用 2.5 倍像素密度畫，手機 1 倍，iPad 2 倍。多個參數用 `&` 接起來，例如 `?seed=12345&wild=1&auto=0`。

### Seed（種子）

學徒畫的每一件作品都有一個 seed，是 0 到 4294967295 的數字。同一個 seed 會得到同一組筆畫：構圖、每一筆的位置和形狀、筆刷、顏色、紙色都相同。

- **寫在網址上。** `?seed=` 只管頁面載入後畫的第一件，之後每一件都是新的 seed。每畫一件（包含自動下一件），頁面會把用到的 seed 寫回網址，所以當下複製網址就能把那一件叫回來。
- **`wild` 也要相同。** 同一個 seed 配不同的 `?wild=` 是不同的作品。網址會兩個都記著。
- **要比對時。** 加上 `&auto=0` 讓頁面停在那一件，例如 [`/view/?seed=12345&auto=0`](https://ileivoivm.github.io/inkField/view/?seed=12345&auto=0)；重新整理後再按一次按鈕。
- **寫在錄影檔裡。** 錄影檔有 `autoPaint` 欄位，記著 seed、`wild` 值、紙的大小、模型名稱和設定。之後模型或設定改了，舊的 seed 會畫出另一件；舊模型沒有保留。
- **在主頁。** Auto Paint 會把用到的 seed 印在瀏覽器的 console；`inkfieldAutoPaint({ seed: 12345 })` 可以指定。主頁上紙的大小也算輸入的一部分。
- **保證的範圍。** 只保證筆畫相同。引擎每次重播都重新模擬墨，所以墨的顆粒和細節每次略有不同，金、銀墨的光影也一直在流動。
- **沒有驗證的。** 只在電腦的 Chrome 測過。Safari 和手機沒有驗證：不同瀏覽器的某些數學函式最後一位可能不同，作品有可能在某一筆開始走向不同。

### CPU 和 GPU

學徒用一個小的神經網路決定每一筆；墨是 inkField 引擎畫的，下面兩個頁面用的是同一個引擎。

| 頁面 | 學徒的網路在哪裡算 | 每一筆（在 RTX 4090 的 PC 上量的） |
|---|---|---|
| [`/view/`](https://ileivoivm.github.io/inkField/view/) | CPU，一般的 JavaScript | 約 26 毫秒 |
| [`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) | 顯示卡，用 WebGPU | 約 19 毫秒 |

`/view-gpu/` 是同一個頁面，把網路改寫成 WebGPU 版（`view-gpu/hand-gpu.js`）；`view/` 和 `apprentice/` 的檔案都沒有改。同一個 seed 在兩個頁面會得到同一組筆畫：WebGPU 版用亂數的順序和 CPU 版相同，卷積也照同樣的順序相加，`?seed=` 在 `/view-gpu/` 的用法和 `/view/` 完全一樣。開頁時它會檢查這張顯示卡算出的卷積是不是和 CPU 逐位元相同，不同就在頁面上說明。沒有 WebGPU 的瀏覽器，`/view-gpu/` 會自己退回 CPU 版；`?infer=cpu` 或 `?infer=gpu` 可以手動指定。時間是在一台 PC 的 Chrome 上用線上頁面量的，換一台電腦數字會不一樣；Safari 和手機沒有驗證。

---

## 關於原始碼

inkField 目前由作者本人積極維護，**暫不開放原始碼**。

當 inkField 不再積極維護時，源碼將以開源授權完整釋出，供社群自由延續、修改與發展。

---

## 安裝為 App / 離線使用（PWA）

inkField 是一個 **Progressive Web App** — 你可以將它安裝到裝置上，並在**完全離線**的狀態下使用（特別適合 iPad / iPhone 在無 Wi-Fi 環境下繪畫）。

### iPad / iPhone（Safari）

1. 用 **Safari** 開啟 https://ileivoivm.github.io/inkField/?_artist:1
2. 點擊 **分享** → **加入主畫面**
3. 第一次啟動時稍等幾秒 — Service Worker 會把所有資源（約 10 MB）下載到本地快取
4. 拔掉 Wi-Fi → 從主畫面點 inkField 圖示 → 仍然可以正常運作

### 桌面（Chrome / Edge）

1. 開啟 https://ileivoivm.github.io/inkField/?_artist:1
2. 點擊網址列右側的**安裝圖示**（或選單 → 「安裝 inkField...」）
3. 以獨立視窗執行，第一次載入後可離線使用

### 注意事項

- 第一次啟動**必須**有網路，才能讓 Service Worker 把資源寫入快取
- iOS Safari 的 Service Worker 快取上限約 50 MB — inkField 完全在這範圍內
- 要取得更新時，重新連網並重新載入一次即可 — 新版本會在背景自動抓取

---

## 技術文件

| 主題 | English | 中文 |
|------|---------|------|
| 專案總覽 | [Overview](https://ileivoivm.github.io/inkField/tech/en/index.html) | [總覽](https://ileivoivm.github.io/inkField/tech/index.html) |
| 筆刷物理 | [Brush Physics](https://ileivoivm.github.io/inkField/tech/en/brush-physics.html) | [筆刷物理學](https://ileivoivm.github.io/inkField/tech/brush-physics.html) |
| 墨水效果 | [Ink Effects](https://ileivoivm.github.io/inkField/tech/en/ink-effects.html) | [墨水效果](https://ileivoivm.github.io/inkField/tech/ink-effects.html) |
| 混色與力場 | [Blend & Flow](https://ileivoivm.github.io/inkField/tech/en/blend-flow.html) | [混色與力場](https://ileivoivm.github.io/inkField/tech/blend-flow.html) |
| 顏色系統 | [Color Journey](https://ileivoivm.github.io/inkField/tech/en/color-journey.html) | [顏色的旅程](https://ileivoivm.github.io/inkField/tech/color-journey.html) |
| 錄製播放 | [Recording](https://ileivoivm.github.io/inkField/tech/en/recording.html) | [錄影帶的秘密](https://ileivoivm.github.io/inkField/tech/recording.html) |
| 特效工廠 | [Effects](https://ileivoivm.github.io/inkField/tech/en/effects.html) | [特效工廠](https://ileivoivm.github.io/inkField/tech/effects.html) |
| AI 代理 | [AI Agent](https://ileivoivm.github.io/inkField/tech/en/ai-json-generation.html) | [AI 代理](https://ileivoivm.github.io/inkField/tech/ai-json-generation.html) |
| 情緒與意圖 | [Emotion](https://ileivoivm.github.io/inkField/tech/en/emotion-intention.html) | [情緒與意圖](https://ileivoivm.github.io/inkField/tech/emotion-intention.html) |

---

## 部署你的作品為 NFT

你可以將自己的錄製檔打包為獨立專案，部署到 [objkt](https://objkt.com/) 等 NFT 平台。步驟如下：

### 1. 準備錄製檔

將你的錄製 JSON 檔放入 `lib/` 資料夾，命名為 `demo.json`：

```
lib/demo.json
```

### 2. 切換為藏家模式

開啟 `index.html`，找到以下兩行設定（約第 44、61 行）：

```javascript
let doDemo = false;            // ← 改為 true
window.APP_MODE = 'artist';    // ← 改為 'collector'
```

改為：

```javascript
let doDemo = true;
window.APP_MODE = 'collector';
```

這樣專案啟動時將自動載入 `lib/demo.json` 並開始播放，同時隱藏所有繪畫 UI。

### 3. 打包上架

將整個專案資料夾壓縮為 `.zip`，上傳至 objkt 等支援 HTML/JS 作品的平台即可。作品將自動運行、播放你的墨跡。

---

## URL 參數說明

inkField 透過網址的查詢參數與 hash 來控制顯示模式與渲染選項。

**格式：** `?_key1:value_key2:value` — 參數以 `_` 分隔，鍵值以 `:` 連接。

### 模式

| 參數 | 範例 | 說明 |
|------|------|------|
| `_artist:1` | `?_artist:1` | 強制進入藝術家模式（完整繪畫 UI） |
| `#N` | `/#5` | 藏家模式 — 載入並播放 `lib/5.json` |

### 畫布尺寸與像素密度

| 參數 | 範例 | 說明 |
|------|------|------|
| `w` | `?_w:1200` | 畫布寬度（像素） |
| `h` | `?_h:800` | 畫布高度（像素） |
| `pix` | `?_pix:2.0` | 像素密度（0.5–5，藏家模式預設 2） |

### 面板開關

| 參數 | 值 | 說明 |
|------|------|------|
| `camera` | `0` / `1` | 攝影機移動 |
| `paper` | `0` / `1` | 紙張紋理 |
| `grid` | `0` / `1` | 格線覆蓋 |
| `path` | `0` / `1` | 未來路徑預覽 |
| `console` | `0` / `1` | 螢幕文字 |
| `loop` | `0` / `1` | 循環播放 |

### 後製特效

| 參數 | 值 | 說明 |
|------|------|------|
| `rs` | `0` / `1` | RS 效果 |
| `distort` | `0` / `1` | 扭曲 shader |
| `cl` | `0` / `1` | 細胞效果 |
| `wd` | `0` / `1` | 白點覆蓋 |
| `gr` | `0` / `1` | 噪點覆蓋 |

### fxhash 整合

| 參數 | 範例 | 說明 |
|------|------|------|
| `fxhash` | `?fxhash=oo...` | fxhash 種子 — 自動進入藏家模式 |
| `fxiteration` | `?fxiteration=5` | 載入指定迭代（`lib/5.json`） |
| `fxcontext` | `?fxcontext=fast-capture` | 擷取模式（關閉 GPU，自動截圖） |

### 範例

```
# 藝術家模式，自訂畫布尺寸
?_artist:1_w:1200_h:800

# 藏家模式，播放第 3 號作品
/#3

# 自訂開關：攝影機關閉、格線開啟、紙張紋理關閉
?_camera:0_paper:0_grid:1

# 完整組合：自訂尺寸、像素密度、特效
?_w:1000_h:1000_pix:2.0_camera:1_rs:0_grid:1_path:0
```

---

## 介面工具（Artist 模式）

畫面左下角有三顆浮動按鈕：

| 按鈕 | 圖示 | 功能 |
|------|------|------|
| **Zen Mode** | `≡` / `＊` | 隱藏所有面板進入專注繪畫模式，再按一次還原 |
| **Collect Panels** | `◎` | 把所有 5 個面板在 3 組預設佈局間循環切換（緊湊 / 攤開 / 貼邊）。面板被拖到螢幕外、或想要乾淨的起始配置時很有用 |
| **testMode**（Brush Control 面板內，CLEAR 按鈕下方） | `testMode` | 進入一個**不紀錄、不影響正式畫面**的臨時試筆區。畫面邊緣會出現紅色虛線框作為視覺提示。再按一次退出，測試期間畫的全部消失，畫布還原到進入前的狀態 |

### Test Mode 細節

- **完整筆刷管線** — 所有筆刷類型、flow 效果、spectral 混色等在測試模式下都原生可用
- **不紀錄** — 測試期間畫的筆畫不會進入錄製 JSON
- **時間中性** — 測試停留時間會累加到 `accumulatedPauseTime`，回放時不會出現停頓
- **可逆** — 退出時從 snapshot 還原 `oldBuffer` / `finalBuffer` / `pingPongBuffer` / `typeMapBuffer` / `newBufferBlack`
- 繪筆進行中無法切換（必須先抬筆）

---

<a id="recordvideo"></a>
## 輸出成影片（逐格圖片序列）

把任何錄製變成逐格精準的定格動畫影片。**Record Video** 按鈕會像 PLAY 一樣
完整重播你的錄製，但把每一格快照成 JPG，最後打包成單一 ZIP 下載。

![Record Video 工作流](assets/recordvideo.png)

工作流：

1. 按 **REC** 開始畫
2. 畫完按 **STOP**
3. 按 **PLAY** 檢查回放
4. 沒問題就按 **RECORD VIDEO**，會自動下載圖片序列的 ZIP

ZIP 內含 `frame_00001.jpg`、`frame_00002.jpg`…，以及一份 `README.txt`
（附有現成的 ffmpeg 指令）。組成影片：

```bash
ffmpeg -framerate 60 -i frame_%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 output.mp4
```

### Record Video 細節

- **逐格精準** — 回放走虛擬 60fps 時鐘，每格之間精確相隔 1/60 秒。
  就算 JPG 編碼拖慢瀏覽器，也不會掉格、時間軸不會漂移
- **完整解析度** — 以畫布的實際像素解析度擷取（含 pixel density），
  不是螢幕顯示尺寸
- **單次播放** — 擷取期間自動關閉 loop 模式，播放一次結束後 ZIP 自動下載
- **可中途停止** — 擷取中按 STOP 一樣會下載已擷取的部分
- **可調設定** — 按 Record Video 之前在 Console 貼上：

  ```js
  window._videoCaptureConfig = { frameSkip: 2, quality: 0.85, maxFrames: 10800 }
  ```

  `frameSkip: 2` 表示每 2 格存 1 張（輸出 30fps，ffmpeg 的 `-framerate`
  記得跟著減半）。`quality` 是 JPG 品質（0–1）。`maxFrames` 是記憶體上限
  （預設 10800 ≈ 60fps 的 3 分鐘）。

---

## 支持

- **ETH:** `0x4EC5B2606aC7d20B1b0030D156F6D789b5873ABD`
- **Tezos:** `tz1SLRzGqX9fuKPx1PAkrDxCvaetr524is11`

---

*© 2026 [Aluan Wang](https://aluanwang.com)*
