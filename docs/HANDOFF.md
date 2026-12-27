# pl-zus-ulga 交接紀錄

- **產品名稱**：PL B2B ZUS Relief Ladder（中文：波蘭新創 B2B ZUS 優惠階梯／波文：Drabinka ulg ZUS (JDG)）
- **版本標記**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字 `v001 · Beta by TaiOne`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="PL"`（Poland JDG B2B ZUS 2025–2026）
- **語系範圍（Beta）**：雙語 `[pl, en]`（首選不支援自動回退 `en`，`#language` 收折於「？」彈窗頂端，R127；摘 `Beta` 轉正前須補齊 18 語介面）
- **評審團 2.1 最終分數**：**94 / 100**（第 2 輪複驗放行，零 P0／零 P1，R105 / R110 / R127 / R130 / R053 / R170 / R161 全數 PASS）
- **發布狀態**：已完成本機乾淨提交與 Local 清單登記，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 實測與驗收紀錄

- `node tools/prepare-preview.mjs`：`v001`，`offline.html` 與來源同步。
- `node --test tools/verify.mjs`：**20 / 20 通過**（含 `LAW_META`、2025/2026 Preferencyjny & Duży ZUS 整數 grosze 精度、首月 1 號 vs 2 號規則、Mały ZUS Plus 120k 門檻、CSV BOM + 公式防注入、`[pl, en]` 回退、18 語 `directory-names.json`、SW 一致性與無孤兒控件）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs . --strict`：**0 error / 0 warning**。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs .`：**8 / 8 關全綠**。
- 無頭實機截圖實測（CDP 禁下載隔離）：
  - 桌機 `1280×800`：`headerH = 44px`、`shRatio = 1.08`、`overflowX = false`
  - 手機 `390×844`（Forecast / Parameters）：`headerH = 44px`、`shRatio = 1.45 / 1.00`、`overflowX = false`

## 18 語系一句話自然簡介草稿（R040）

- **en**: Forecast monthly Polish JDG social security (ZUS) and health contributions from Ulga na start through Preferencyjny ZUS, Mały ZUS Plus, and Duży ZUS.
- **zh-TW**: 試算波蘭 JDG 自開業 Ulga na start、Preferencyjny ZUS、Mały ZUS Plus 到 Duży ZUS 的每月 ZUS 與健康保費階梯預測（適用波蘭）。
- **zh-CN**: 试算波兰 JDG 从开业 Ulga na start、Preferencyjny ZUS、Mały ZUS Plus 到 Duży ZUS 的每月 ZUS 与健康保费阶梯预测（适用波兰）。
- **ja**: ポーランド個人事業主（JDG）のUlga na startからPreferencyjny、Mały ZUS Plus、Duży ZUSまでの月額ZUS負担を予測。
- **ko**: 폴란드 개인사업자(JDG)의 Ulga na start부터 Preferencyjny ZUS, Mały ZUS Plus, Duży ZUS까지 월별 ZUS 비용을 예측합니다.
- **es**: Calcula la evolución mensual del ZUS polaco para JDG desde Ulga na start y Preferencyjny hasta Mały ZUS Plus y Duży ZUS.
- **pt**: Simule a evolução mensal do ZUS na Polônia (JDG) de Ulga na start e Preferencyjny até Mały ZUS Plus e Duży ZUS.
- **fr**: Estimez l’évolution mensuelle du ZUS polonais (JDG) d’Ulga na start à Preferencyjny, Mały ZUS Plus et Duży ZUS.
- **de**: Berechnen Sie die monatlichen ZUS-Beiträge für polnische JDG von Ulga na start über Preferencyjny und Mały ZUS Plus bis Duży ZUS.
- **it**: Simula i costi mensili ZUS per JDG in Polonia da Ulga na start a Preferencyjny ZUS, Mały ZUS Plus e Duży ZUS.
- **ru**: Прогноз ежемесячных взносов ZUS для польского ИП (JDG): Ulga na start, Preferencyjny ZUS, Mały ZUS Plus и Duży ZUS.
- **tr**: Polonya JDG işletmeleri için Ulga na start’tan Preferencyjny ZUS, Mały ZUS Plus ve Duży ZUS’a kadar aylık ZUS maliyetlerini hesaplayın.
- **ar**: احسب توقعات اشتراكات ZUS الشهرية للأعمال البولندية (JDG) من Ulga na start حتى Duży ZUS محليًا ودون إنترنت.
- **hi**: पोलैंड JDG के लिए Ulga na start से Preferencyjny ZUS, Mały ZUS Plus और Duży ZUS तक मासिक ZUS शुल्क का अनुमान लगाएं।
- **bn**: পোল্যান্ডের JDG ব্যবসার জন্য Ulga na start থেকে Preferencyjny ZUS, Mały ZUS Plus ও Duży ZUS পর্যন্ত মাসিক ZUS খরচ হিসাব করুন।
- **id**: Hitung proyeksi iuran ZUS bulanan JDG Polandia dari Ulga na start, Preferencyjny ZUS, Mały ZUS Plus, hingga Duży ZUS.
- **vi**: Dự báo chi phí ZUS hàng tháng cho hộ kinh doanh JDG tại Ba Lan từ Ulga na start qua Preferencyjny, Mały ZUS Plus đến Duży ZUS.
- **th**: คำนวณประมาณการเงินสมทบ ZUS รายเดือนสำหรับธุรกิจ JDG ในโปแลนด์ตั้งแต่ Ulga na start จนถึง Duży ZUS แบบออฟไลน์

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T17:43:28.978Z
- **GitHub 儲存庫**：https://github.com/peterkuo/pl-zus-ulga（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pl-zus-ulga/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs pl-zus-ulga --sync --queue` 投遞至 `webApps` 待合批收錄。
