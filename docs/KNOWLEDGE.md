# pl-zus-ulga 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `pl-zus-ulga` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 協助波蘭 B2B JDG（個體戶）創業者在完全本機離線、零上傳環境下，精準掌握「Ulga na start（6 個完整月，僅健康保費）→ Preferencyjny ZUS（24 個完整月）→ Mały ZUS Plus（≤ 120,000 zł 年營收可享最高 36 個月）→ Duży ZUS」的 72 個月月費跳級時間點與金額變化。

### 🏛️ 不可動憲法原則
- **(A) 類地區限定標示與法規常數**：`index.html` 標註 `data-region="PL"`，`calc.js` 導出標準 `LAW_META`（`region: 'PL'`, `taxYear: '2025-2026'`, `reviewDue: '2027-01-01'`）；過 `reviewDue` 顯示低調黃色警示條並保持開放試算，結果旁與「？」內皆具免責三要素。
- **整數 grosze 與 `Date.UTC()` 精算**：所有金額以 1/100 PLN（grosze）整數運算並先拆項捨入再加總；月份推算與開業日判斷一律使用 `Date.UTC()` 免疫夏令時間誤差。
- **Beta 雙語與極簡主頁**：Beta 期維持 `[pl, en]` 雙語（首選不支援一律回退 `en`），`#language` 與 `#share` 均收進「？」彈窗頂端，`#moreApps` 只放「？」彈窗底部；摘除 Beta 轉正式版前必須補齊全 18 語介面。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前須在 AI 內部完成「硬防線全綠 ⇄ 獨立唯讀評審團 2.1 雙端截圖打分（≥ 90 分且零 P0/P1）」閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜**2027 年後費率推估基準**｜目前法規常數鎖定 2025 與 2026 年波蘭官方費率（2026 最低薪資 4,806 zł、預測均薪 9,420 zł）；2027 年起在尚未發布新公告前暫沿用 2026 年費率試算並標記 `projectedRates`，待 2027 官方公布後補進 `ZUS_RATES[2027]` 並更新 `LAW_META.reviewDue`。
- `2026-12-27`｜**桌機一屏密度取捨**｜將年度／72 個月明細表收折為 `#scheduleDetails`（桌機預設收合維持 `shRatio=1.08`，手機點「Schedule」分頁或執行 A4 列印時由 JS 自動展開），兼顧一屏看懂 4 階段跳級與完整表單列印。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策
- `2026-12-27`｜開業日 1 號與 2 號差異｜波蘭法規對非每月 1 日開業者不計入首個不完整月至 6／24 個完整月配額，首月預設 `2026-01-02` 搭配一鍵切換「1st / 2nd (+1 mo)」，開箱即展現實務價值。
- `2026-12-27`｜預設情境點亮全 4 階段｜預設 `9 500 zł/mo`（年 114,000 zł ≤ 120,000 zł），同時讓 4 階段一次顯現，並附 `15 000 zł · IT B2B` 一鍵按鈕示範超過 120k 門檻直接跳過 Mały ZUS Plus。

### 踩坑與解法
- `2026-12-27`｜`site.js` 母版殘留 `count` 變數｜`template/site.js` 預設 `canApplyUpdate()` 依賴計數器變數 `count === 0`，改名為 `window.__hasUnsavedWork` 掛鉤後消除安裝版手動更新 `ReferenceError` `[promote:global]`。
- `2026-12-27`｜R105 限縮 `@media screen` 後的列印滲漏｜`@media print` 須保留 `[hidden] { display: none !important; }`（位於 `.panel, .panel[hidden]` 之前）及 `[hidden]:not(.panel)`，否則 `.review-banner` 與隱藏 `#costsField` 會印出，並會觸發 `stability-lint --strict` `css-print-hidden-guard` 警告（`v002` 已修補歸零） `[promote:family]`。
- `2027-01-01`｜`calculator-kit` `const`／`logic.if` 直接回傳 `$p.*` 字串型態｜`engine.mjs` 的 `resolveToken` 讀取 JSON `params` 時回傳字串（如 `"49835"`），若未經 `math.*` 節點直接輸出為 `money`/`integer`，自動產生的 `batch-probes.mjs` 嚴格比對會失敗（`'49835' !== 49835`）。在 `descriptor.json` 以 `math.add(..., { int: "0" })` 正規化為 BigInt 即可無痛對齊，並已投遞共通規範提案 `[promote:family]`。
- `2027-01-01`｜`v002` A 軌 `calculator-kit` 單一引擎架構與 `PL-ZUS-ULGA-P1-001`｜`calc.js` 改為 `CalculatorKit` + `CalculatorDescriptor` 單一引擎轉接層（`calc-kit.js` / `calc-descriptor.js` 置於 `calc.js` 之前並同步列入 `sw.js` 與 `offline.html`）；保留 `pl-zus-ulga.state.v1` 原鍵與 `reviewDue: 2027-01-01`（不因換代順延），完整保留 `PL-ZUS-ULGA-P1-001` 清空起日撤下預測護欄。

### 🚫 故意不做／已否決方案
- `2026-12-27`｜不將 4 階段結果與明細表同時預設攤平於桌機右欄｜會使 `1280×800` `shRatio` 升至 `1.45`，改為折疊 `#scheduleDetails` 並於列印與手機分頁自動展開。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮條目）
