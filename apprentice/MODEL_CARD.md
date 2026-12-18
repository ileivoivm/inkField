# Model card — inkField apprentice 20j

**English** · [中文](#中文)

| | |
|---|---|
| Model | inkField apprentice **20j + start-point fix** (live since 2026-12-16; recordings name it `20j-s1`) |
| Author | Aluan Wang |
| License | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), **model weights only** — full text in [LICENSE-MODEL](../LICENSE-MODEL) |
| Suggested credit | **Apprentice model by Aluan Wang** |
| Used by | [`/view/`](https://ileivoivm.github.io/inkField/view/), [`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) and the *Auto Paint* button |

The apprentice is a set of small networks trained on Aluan's own inkField recordings. `hand-weights.js` holds the 20j weights; the other six files are networks from the 19v round that 20j builds on, unchanged. The start-point fix is a setting in the code (`auto-paint.js`, `hand.js`), not a change to the weights.

## Files covered by CC BY 4.0

Each file starts with a short comment naming the author, the model and the license. The numbers in the files are exactly the ones the model was trained to; adding the comment changed none of them. The SHA-256 below is of the whole file as it is in this repository.

| File | What it is | SHA-256 |
|---|---|---|
| `hand-weights.js` | the hand: decides each stroke (20j) | `94dc7ae8559ffe756d4802a602aa2fd02a317dc857fc91a1b49c796940a268a7` |
| `long-weights.js` | long strokes (19v) | `3d687fd019fd611816e9e11cbce25b9f34a7c3f30e222e609dff6b3beb8629bd` |
| `duet.js` | stroke shapes (19v) | `0642d7d94a2b47de3333c510d537710fd92572433e28a02c14ab6aeaca74d12c` |
| `scene.js` | where on the paper to start (19v) | `ac30ae1966c8400cb2e8bb06780497e90d280ae4ab1e9f1bf800ff403b871844` |
| `seq.js` | the last few strokes (19v) | `7a308bb44a36aa00e7dd86c64946d493866d439c11f506ac804b484b7bfce515` |
| `phase.js` | composition and detail phases (19v) | `00bfddbe8cb7212653f3402de08857167238136c146ebe558449d8822eb8af9a` |
| `brush.js` | brush, pressure and speed (19v) | `89d44965fb33dfb9d27aaa8c832800c0c5c9524f371da2ce2a87f3d2e77e5e1c` |

Check a copy with `sha256sum apprentice/hand-weights.js` (macOS: `shasum -a 256 …`).

## Not covered

- The inference code (`hand.js`, `apprentice.js`, `long.js`, `brush-net.js`, `auto.js`, `auto-paint.js`, `view-gpu/`) and the inkField engine stay under [LICENSE](../LICENSE).
- The tables taken from Aluan's works (`auto-data.js`, `brush-lib.js`, `ptex.js`, `c17.js`, `c18.js`) stay under [LICENSE](../LICENSE).

## How to credit

You may use, share and adapt the weights for any purpose, including commercial work, as long as you credit the author, link the license and say if you changed them. For example:

> Apprentice model by Aluan Wang (inkField apprentice 20j), CC BY 4.0 — https://github.com/ileivoivm/inkField

---

## 中文

| | |
|---|---|
| 模型 | inkField 學徒 **20j＋起點修正**（2026-12-16 上線；錄影檔裡叫 `20j-s1`） |
| 作者 | Aluan Wang |
| 授權 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hant)，**只涵蓋模型權重**；全文在 [LICENSE-MODEL](../LICENSE-MODEL) |
| 建議署名 | **Apprentice model by Aluan Wang** |
| 用在 | [`/view/`](https://ileivoivm.github.io/inkField/view/)、[`/view-gpu/`](https://ileivoivm.github.io/inkField/view-gpu/) 和 *Auto Paint 自動繪畫* 按鈕 |

學徒是幾個用阿亂自己的 inkField 錄影訓練的小網路。`hand-weights.js` 是 20j 的權重；另外六個檔是 20j 沿用的 19v 網路，沒有改。起點修正是程式裡的設定（`auto-paint.js`、`hand.js`），不是改權重。

上面英文段的表列出以 CC BY 4.0 授權的 7 個檔和各自的 SHA-256。每個檔開頭有一小段註解寫作者、模型和授權；權重數值一個都沒有改。SHA-256 是這個 repo 裡整個檔案的雜湊。

不在 CC BY 4.0 範圍內的：推論程式（`hand.js`、`apprentice.js`、`long.js`、`brush-net.js`、`auto.js`、`auto-paint.js`、`view-gpu/`）、inkField 引擎，以及取自阿亂作品的表（`auto-data.js`、`brush-lib.js`、`ptex.js`、`c17.js`、`c18.js`），都照 [LICENSE](../LICENSE)。

可以免費使用、分享、改作，包括商用；須署名作者、附上授權連結，並說明有沒有修改。例如：

> Apprentice model by Aluan Wang (inkField apprentice 20j), CC BY 4.0 — https://github.com/ileivoivm/inkField
