# pl-zus-ulga 交接紀錄

- **產品名稱**：PL B2B ZUS Relief Ladder（中文：波蘭新創 B2B ZUS 優惠階梯／波文：Drabinka ulg ZUS (JDG)）
- **版本標記**：`v002 · Beta`（`version.js` 為 `v002`，頁首低調純文字 `v002 · Beta by TaiOne`）
- **架構狀態**：已完成 A 軌 `calculator-kit`（`engineVersion 1.1.0` / `compilerVersion 1.1.0`）同位取代與單一引擎接線（`calc-kit.js` + `calc-descriptor.js` + `calc.js` adapter），並完整封存 `v001` 至 `history/v001.html`。
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="PL"`（Poland JDG B2B ZUS 2025–2026）
- **語系範圍（Beta）**：雙語 `[pl, en]`（首選不支援自動回退 `en`，`#language` 收折於「？」彈窗頂端，R127；摘 `Beta` 轉正前須補齊 18 語介面）
- **評審團 2.1 最終分數**：**95 / 100**（桌機 `1280×800` 與手機 `390×844` 雙端實看截圖自評，零 P0／零 P1，R053 / R105 / R110 / R127 / R130 / R161 / R170 / R202 / R203 全數通過）

## Parity Matrix（`v001` → `v002` 同位取代，零功能閹割）

| ID | 既有功能 / 賣點 | 處置 | 驗證證據 |
| --- | --- | --- | --- |
| PL-01 | `LAW_META`（PL / 2025–2026 / `reviewDue: 2027-01-01` 不因換代順延）與過期黃條 | `preserved` | `verify.mjs`、`desktop-1280x800.png`（2027-01-01 實顯提醒條且保持開放） |
| PL-02 | `Ulga na start`（6 個完整月 + 開業非 1 日 +1 月）與 `Preferencyjny ZUS`（24 個完整月） | `preserved` | 2,200 組三方對拍、150 組階梯情境、`tools/oracles/index.json` |
| PL-03 | `Mały ZUS Plus`（≤ 120,000 zł 按營業日比例上限、≥ 60 天、上下限鉗制與 FP 門檻） | `preserved` | R230 `mzp120kBoundary` / `mzpDays60Boundary` / `mzpPrevDaysField` |
| PL-04 | `Duży ZUS` 與 2025 / 2026 雙年度半開區間 `ruleSets` + 2027+ 標記 `projectedRates` | `preserved` | R230 `yearRuleSet2025To2026`、Mutation M2 |
| PL-05 | 3 稅制健康保費（`Ryczałt` 三級距 / `Skala 9%` / `Liniowy 4.9%` 與最低保費底線） | `preserved` | R230 `ryczaltLowTierBoundary` / `ryczaltMidTierBoundary` + Oracle 10 案 |
| PL-06 | 72 個月（12–120 月）階梯視覺條、月檢視器、年度／月度表、BOM + 防注入 CSV、A4 列印 | `preserved` | `verify.mjs` 20/20、`printCheck`（隱藏欄不外洩且自動展開明細表） |
| PL-07 | 既有 `pl-zus-ulga.state.v1` 與 `pl-zus-ulga.language` 儲存鍵相容與雙向回退 | `preserved` | `migration-test.mjs` 雙向回退演練＋損毀 JSON 保護通過 |
| PL-08 | `PL-ZUS-ULGA-P1-001` 清空 `#startDate` 撤下預測、禁用 CSV/列印並顯示 `⚠ 📅` | `preserved` | CDP `pendingCheck` 5/5 通過（含恢復輸入即復原） |
| PL-09 | `R202` 列印 `[hidden]` 護欄（消除 `stability-lint --strict` 既有 warning） | `improved` | `stability-lint --strict` 0 error / 0 warning |

## `v002` 實測與驗收紀錄

- **R0 法規書**：`node tools/check-law-spec.mjs pl-zus-ulga --require-r0-verified` → `ok: true`, `R0-VERIFIED`, 2 official URLs, 5 spot checks, 0 errors/warnings。
- **R274 證據查詢**：`law-evidence.mjs --app pl-zus-ulga` 回傳 `no matching evidence`（無外部攔截）。
- **三方對拍（舊引擎 × 新引擎 × 獨立 Oracle）**：**2,200 / 2,200 全數一致**、**6,600 / 6,600 不變量通過**（0 regressions / 0 bothWrong / 0 unresolved / 0 invariantFailures）。
- **多月階梯完整對拍（12–120 月 × 2025/2026/2027）**：**150 / 150 全數一致**。
- **突變測試**：**7 / 7 領域突變 100% 攔截**。
- **資料遷移與回退演練**：`runBidirectionalRollbackDrill` 通過；損毀 v1 JSON 回傳 `invalid-v1-preserved` 不覆蓋原鍵。
- **`node --test tools/verify.mjs`**：**20 / 20 通過**（含 `offline.html` 與 `history/v001.html` 隔離驗證）。
- **`node tools/verify-calc-app.mjs pl-zus-ulga --require-law-spec --smoke`**：**`ok: true`**（`oracleCount: 10`, `r230Checks: 9`, `lint: 0 error(s), 0 warn(s), 1 info`, `smoke: 8/8 gates`）。
- **無頭 CDP 截圖與互動檢查**：
  - 桌機 `1280×800`：`headerH = 44px`, `shRatio = 1.15`（含 2027-01-01 黃色提醒條）, `overflowX = false`, `heroTotal = 1 286.76 zł`, `errors = []`
  - 手機 `390×844`（Forecast / Parameters）：`headerH = 44px`, `shRatio = 1.55 / 1.07`, `overflowX = false`, `errors = []`
  - `pendingCheck` 5/5 通過、`printCheck` 3/3 通過

## 待留意事項（供下輪跨年更新）

- `docs/LAW-SPEC.md` 載明 `reviewDue: 2027-01-15`，既有 `calc.js` / `verify.mjs` / `KNOWLEDGE.md` 為 `2027-01-01`；依 `CALCULATOR-KIT-MIGRATION.md`「不因換代自動順延覆核日」，`v002` 維持 `reviewDue: 2027-01-01`（2027-01-01 已如期亮起低調黃色提醒條）。待波蘭官方確認 2027 費率後另案更新 `pl2027` ruleSet 與 `LAW_META.reviewDue`。

## GitHub 發布紀錄

- **GitHub 儲存庫**：https://github.com/peterkuo/pl-zus-ulga（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pl-zus-ulga/
- **歷史版本**：`v001`（`b7356e0`）已封存至 `history/v001.html` 並登錄 `history/index.json`
- **發布版號**：`v002`（A 軌 `calculator-kit` 同位取代 + `PL-ZUS-ULGA-P1-001` 修復 + `R202` 列印護欄；已透過 `publish-app.mjs pl-zus-ulga --sync --queue` 投遞 `directory-queue`）
