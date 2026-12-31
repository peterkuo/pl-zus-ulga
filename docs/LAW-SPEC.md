# LAW-SPEC: Poland 2026 Startup ZUS Relief — Ulga na Start & Preferencyjny ZUS (`pl-zus-ulga`)

## 1. Metadata & Effective Window
- **App Slug**: `pl-zus-ulga`
- **Jurisdiction**: Poland (PL — Zakład Ubezpieczeń Społecznych / ZUS)
- **Statute / Scheme**: Prawo przedsiębiorców Art. 18 (*Ulga na start* 6 Months PLN 0 Social) & Ustawa o systemie ubezpieczeń społecznych Art. 18a (*Preferencyjny ZUS* 24 Months = 30% of 2026 Min Wage PLN 4,806 -> Base PLN 1,441.80) vs *Duży ZUS* (60% of PLN 9,420 -> Base PLN 5,652.00)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: PLN (zł); each contribution rounded half-up to `PLN 0.01` (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | ZUS (zus.pl) | Ulga na start i Preferencyjne składki (2026 — 30 % minimalnego wynagrodzenia 4 806 zł = podstawa 1 441,80 zł; składka zdrowotna min. 432,54 zł) | https://www.zus.pl/baza-wiedzy/skladki-wskazniki-odsetki/skladki/wysokosc-skladek-na-ubezpieczenia-spoleczne |
| S2 | Biznes.gov.pl | Ulgi w ZUS dla nowych firm (Ulga na start 6 mies., Preferencyjny ZUS 24 mies., Duży ZUS) | https://www.biznes.gov.pl/pl/portal/00285 |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `stage` | enum | `ulga_na_start` \| `preferencyjny` \| `duzy_zus` | `preferencyjny` | Months 1–6: `ulga_na_start`; Months 7–30: `preferencyjny`; Month 31+: `duzy_zus`. |
| `includeSickness` | boolean | `true` \| `false` | `true` | Optional `2.45%` sickness contribution (*ubezpieczenie chorobowe*). |

### 3.2 Core Statutory Rules (2026)
1. **2026 Minimum Wage**: **`PLN 4,806.00/mo`**.
2. **Ulga na start (Months 1–6)**: **`PLN 0.00`** social ZUS; only health insurance (2026 min **`PLN 432.54/mo`** = `9% × 4,806`).
3. **Preferencyjny ZUS (Months 7–30, 24 full months)**: Base = `30% × 4,806` = **`PLN 1,441.80/mo`**.
   - Pension `19.52%` = `281.44`, Disability `8.00%` = `115.34`, Accident `1.67%` = `24.08`, Labor Fund (FP) = **`0.00`** (exempt).
   - Total excl. sickness = **`PLN 420.86/mo`**; incl. optional `2.45%` sickness (`35.32`) = **`PLN 456.18/mo`**.
4. **Duży ZUS (Month 31+)**: Base = `60% × 9,420` = **`PLN 5,652.00/mo`** -> **`PLN 1,788.29/mo`** excl. sickness (`+138.47` FP) or **`PLN 1,926.76/mo`** incl. sickness.

### 3.3 Exact Calculation Algorithm
```text
if stage == 'ulga_na_start': socialPln = 0
else if stage == 'preferencyjny':
  base = 1441.80
  socialPln = round2(base*0.1952) + round2(base*0.08) + round2(base*0.0167) + (includeSickness ? round2(base*0.0245) : 0)
else:
  base = 5652.00
  socialPln = round2(base*0.1952) + round2(base*0.08) + round2(base*0.0167) + round2(base*0.0245) + (includeSickness ? round2(base*0.0245) : 0)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Ulga na start Months 1–6 -> Social ZUS PLN 0.00/mo, min Health PLN 432.54/mo)**: `stage=ulga_na_start, socialPln=0, minHealthPln=432.54` (S1, S2).
2. **Case 2 (Preferencyjny ZUS excl. sickness -> Base 1,441.80, Social PLN 420.86/mo)**: `stage=preferencyjny, includeSickness=false, base=1441.8, socialPln=420.86` (S1).
3. **Case 3 (Preferencyjny ZUS incl. 2.45% sickness -> 420.86 + 35.32 = PLN 456.18/mo)**: `stage=preferencyjny, includeSickness=true, socialPln=456.18` (S1).
4. **Case 4 (Duży ZUS excl. sickness -> Base 5,652.00, Social PLN 1,788.29/mo)**: `stage=duzy_zus, includeSickness=false, base=5652, socialPln=1788.29` (S1).
5. **Case 5 (Monthly social savings Preferencyjny incl. sickness 456.18 vs Duży ZUS incl. sickness 1,926.76 -> PLN 1,470.58/mo)**: `savingsMonthlyPln=1470.58` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Independent R0 audit confirmed 2026 ZUS constants (minWage PLN 4,806, avgWage PLN 9,420, minHealth PLN 432.54, Preferencyjny base PLN 1,441.80 -> 420.86/456.18, Duzy ZUS base PLN 5,652 -> 1,788.29/1,926.76) match all 5 spot checks. | S1, S2 |
