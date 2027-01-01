'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "pl-zus-ulga",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "splitByPeriod",
  "LAW_META": {
    "region": "PL",
    "jurisdiction": "PL",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Zakład Ubezpieczeń Społecznych (ZUS) / biznes.gov.pl",
    "officialUrl": "https://www.zus.pl/baza-wiedzy/skladki-wskazniki-odsetki/skladki/wysokosc-skladek-na-ubezpieczenia-spoleczne",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Warsaw",
    "sources": [
      "S1: ZUS — Wysokość składek na ubezpieczenia społeczne (2026: min. wage PLN 4,806.00, avg. wage PLN 9,420.00, min. health PLN 432.54, Preferencyjny base PLN 1,441.80 -> 420.86/456.18, Duży ZUS base PLN 5,652.00 -> 1,788.29/1,926.76)",
      "S2: Biznes.gov.pl — Ulgi w ZUS dla nowych firm (Ulga na start 6 full mo., Preferencyjny ZUS 24 full mo., Mały ZUS Plus up to 36 mo. <= PLN 120,000/yr, Duży ZUS)"
    ],
    "exclusions": [
      "2027+ forecast months reuse 2026 statutory rates as projected baseline until official 2027 ZUS announcement",
      "Excludes PIT income tax and ZUS ZZA/ZUA filing workflows"
    ],
    "assumptions": [
      "Standard accident insurance rate 1.67% (up to 9 insured persons)",
      "Each statutory contribution is rounded half-up to 0.01 PLN (1 grosz) before summing"
    ]
  },
  "ruleSets": [
    {
      "id": "pl-zus-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "pl2025"
    },
    {
      "id": "pl-zus-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "pl2026"
    }
  ],
  "format": {
    "currency": "PLN",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "stage",
      "type": "enum",
      "options": [
        "ulga_na_start",
        "ulga",
        "preferencyjny",
        "maly_zus_plus",
        "duzy_zus"
      ],
      "default": "preferencyjny",
      "privacy": "public",
      "required": true
    },
    {
      "id": "includeSickness",
      "type": "boolean",
      "default": true,
      "privacy": "public",
      "required": true
    },
    {
      "id": "taxForm",
      "type": "enum",
      "options": [
        "ryczalt",
        "skala",
        "liniowy"
      ],
      "default": "ryczalt",
      "privacy": "public",
      "required": true
    },
    {
      "id": "monthlyRevenue",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "9500",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyCost",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "1200",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "mzpEnabled",
      "type": "boolean",
      "default": true,
      "privacy": "public",
      "required": true
    },
    {
      "id": "formerEmployer",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "mzpPrevRevenue",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "114000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "mzpPrevIncome",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "84000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "mzpPrevDays",
      "type": "integer",
      "min": "1",
      "max": "366",
      "default": "365",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "pl2025": {
      "minWageGrosze": "466600",
      "avgWageGrosze": "867300",
      "minHealthGrosze": "31496",
      "ryczaltHealthLow": "46166",
      "ryczaltHealthMid": "76943",
      "ryczaltHealthHigh": "138497",
      "rycLowLimitGrosze": "6000000",
      "rycMidLimitGrosze": "30000000",
      "mzpRevLimitGrosze": "12000000",
      "maxPlnGrosze": "10000000000",
      "emerytalnaBps": "1952",
      "rentowaBps": "800",
      "wypadkowaBps": "167",
      "chorobowaBps": "245",
      "fpBps": "245",
      "skalaHealthBps": "900",
      "liniowyHealthBps": "490"
    },
    "pl2026": {
      "minWageGrosze": "480600",
      "avgWageGrosze": "942000",
      "minHealthGrosze": "43254",
      "ryczaltHealthLow": "49835",
      "ryczaltHealthMid": "83058",
      "ryczaltHealthHigh": "149504",
      "rycLowLimitGrosze": "6000000",
      "rycMidLimitGrosze": "30000000",
      "mzpRevLimitGrosze": "12000000",
      "maxPlnGrosze": "10000000000",
      "emerytalnaBps": "1952",
      "rentowaBps": "800",
      "wypadkowaBps": "167",
      "chorobowaBps": "245",
      "fpBps": "245",
      "skalaHealthBps": "900",
      "liniowyHealthBps": "490"
    }
  },
  "nodes": [
    {
      "id": "checkedRevenue",
      "op": "round.clamp",
      "args": [
        "$in.monthlyRevenue"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPlnGrosze",
      "errorField": "monthlyRevenue"
    },
    {
      "id": "checkedCost",
      "op": "round.clamp",
      "args": [
        "$in.monthlyCost"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPlnGrosze",
      "errorField": "monthlyCost"
    },
    {
      "id": "checkedMzpPrevRev",
      "op": "round.clamp",
      "args": [
        "$in.mzpPrevRevenue"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPlnGrosze",
      "errorField": "mzpPrevRevenue"
    },
    {
      "id": "checkedMzpPrevInc",
      "op": "round.clamp",
      "args": [
        "$in.mzpPrevIncome"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPlnGrosze",
      "errorField": "mzpPrevIncome"
    },
    {
      "id": "checkedMzpPrevDays",
      "op": "round.clamp",
      "args": [
        "$in.mzpPrevDays"
      ],
      "hardMin": {
        "int": "1"
      },
      "hardMax": {
        "int": "366"
      },
      "errorField": "mzpPrevDays"
    },
    {
      "id": "minHealthOut",
      "op": "math.add",
      "args": [
        "$p.minHealthGrosze",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "prefBase",
      "op": "math.mulDivRound",
      "args": [
        "$p.minWageGrosze",
        {
          "int": "30"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "duzyBase",
      "op": "math.mulDivRound",
      "args": [
        "$p.avgWageGrosze",
        {
          "int": "60"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mzpDaysCapped",
      "op": "math.min",
      "args": [
        "$n.checkedMzpPrevDays",
        {
          "int": "365"
        }
      ]
    },
    {
      "id": "mzpRevCap",
      "op": "math.mulDivRound",
      "args": [
        "$p.mzpRevLimitGrosze",
        "$n.mzpDaysCapped",
        {
          "int": "365"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mzpDaysOk",
      "op": "logic.gte",
      "args": [
        "$n.checkedMzpPrevDays",
        {
          "int": "60"
        }
      ]
    },
    {
      "id": "mzpRevOk",
      "op": "logic.lte",
      "args": [
        "$n.checkedMzpPrevRev",
        "$n.mzpRevCap"
      ]
    },
    {
      "id": "mzpNotFormer",
      "op": "logic.not",
      "args": [
        "$in.formerEmployer"
      ]
    },
    {
      "id": "mzpEligible",
      "op": "logic.and",
      "args": [
        "$in.mzpEnabled",
        "$n.mzpNotFormer",
        "$n.mzpDaysOk",
        "$n.mzpRevOk"
      ]
    },
    {
      "id": "mzpIncPositive",
      "op": "logic.gt",
      "args": [
        "$n.checkedMzpPrevInc",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "mzpAvgMonthly",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedMzpPrevInc",
        {
          "int": "30"
        },
        "$n.checkedMzpPrevDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mzpRawBase",
      "op": "math.mulDivRound",
      "args": [
        "$n.mzpAvgMonthly",
        {
          "int": "1"
        },
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mzpFloored",
      "op": "math.max",
      "args": [
        "$n.prefBase",
        "$n.mzpRawBase"
      ]
    },
    {
      "id": "mzpClamped",
      "op": "math.min",
      "args": [
        "$n.duzyBase",
        "$n.mzpFloored"
      ]
    },
    {
      "id": "mzpBase",
      "op": "logic.if",
      "args": [
        "$n.mzpIncPositive",
        "$n.mzpClamped",
        "$n.prefBase"
      ]
    },
    {
      "id": "isUlgaLong",
      "op": "logic.eq",
      "args": [
        "$in.stage",
        {
          "literal": "ulga_na_start"
        }
      ]
    },
    {
      "id": "isUlgaShort",
      "op": "logic.eq",
      "args": [
        "$in.stage",
        {
          "literal": "ulga"
        }
      ]
    },
    {
      "id": "isUlga",
      "op": "logic.or",
      "args": [
        "$n.isUlgaLong",
        "$n.isUlgaShort"
      ]
    },
    {
      "id": "isPref",
      "op": "logic.eq",
      "args": [
        "$in.stage",
        {
          "literal": "preferencyjny"
        }
      ]
    },
    {
      "id": "isMzp",
      "op": "logic.eq",
      "args": [
        "$in.stage",
        {
          "literal": "maly_zus_plus"
        }
      ]
    },
    {
      "id": "mzpOrDuzyBase",
      "op": "logic.if",
      "args": [
        "$n.isMzp",
        "$n.mzpBase",
        "$n.duzyBase"
      ]
    },
    {
      "id": "nonUlgaBase",
      "op": "logic.if",
      "args": [
        "$n.isPref",
        "$n.prefBase",
        "$n.mzpOrDuzyBase"
      ]
    },
    {
      "id": "activeBase",
      "op": "logic.if",
      "args": [
        "$n.isUlga",
        {
          "int": "0"
        },
        "$n.nonUlgaBase"
      ]
    },
    {
      "id": "emerytalna",
      "op": "math.mulDivRound",
      "args": [
        "$n.activeBase",
        "$p.emerytalnaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rentowa",
      "op": "math.mulDivRound",
      "args": [
        "$n.activeBase",
        "$p.rentowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "wypadkowa",
      "op": "math.mulDivRound",
      "args": [
        "$n.activeBase",
        "$p.wypadkowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "chorobowaFull",
      "op": "math.mulDivRound",
      "args": [
        "$n.activeBase",
        "$p.chorobowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "chorobowa",
      "op": "logic.if",
      "args": [
        "$in.includeSickness",
        "$n.chorobowaFull",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasFp",
      "op": "logic.gte",
      "args": [
        "$n.activeBase",
        "$p.minWageGrosze"
      ]
    },
    {
      "id": "fpFull",
      "op": "math.mulDivRound",
      "args": [
        "$n.activeBase",
        "$p.fpBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "funduszPracy",
      "op": "logic.if",
      "args": [
        "$n.hasFp",
        "$n.fpFull",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "socialER",
      "op": "math.add",
      "args": [
        "$n.emerytalna",
        "$n.rentowa"
      ]
    },
    {
      "id": "socialWC",
      "op": "math.add",
      "args": [
        "$n.wypadkowa",
        "$n.chorobowa"
      ]
    },
    {
      "id": "deductibleSocial",
      "op": "math.add",
      "args": [
        "$n.socialER",
        "$n.socialWC"
      ]
    },
    {
      "id": "socialTotal",
      "op": "math.add",
      "args": [
        "$n.deductibleSocial",
        "$n.funduszPracy"
      ]
    },
    {
      "id": "baseEmerytalna",
      "op": "math.mulDivRound",
      "args": [
        "$n.duzyBase",
        "$p.emerytalnaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseRentowa",
      "op": "math.mulDivRound",
      "args": [
        "$n.duzyBase",
        "$p.rentowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseWypadkowa",
      "op": "math.mulDivRound",
      "args": [
        "$n.duzyBase",
        "$p.wypadkowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseChorobowaFull",
      "op": "math.mulDivRound",
      "args": [
        "$n.duzyBase",
        "$p.chorobowaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseChorobowa",
      "op": "logic.if",
      "args": [
        "$in.includeSickness",
        "$n.baseChorobowaFull",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "baseHasFp",
      "op": "logic.gte",
      "args": [
        "$n.duzyBase",
        "$p.minWageGrosze"
      ]
    },
    {
      "id": "baseFpFull",
      "op": "math.mulDivRound",
      "args": [
        "$n.duzyBase",
        "$p.fpBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseFp",
      "op": "logic.if",
      "args": [
        "$n.baseHasFp",
        "$n.baseFpFull",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "baseSocialER",
      "op": "math.add",
      "args": [
        "$n.baseEmerytalna",
        "$n.baseRentowa"
      ]
    },
    {
      "id": "baseSocialWC",
      "op": "math.add",
      "args": [
        "$n.baseWypadkowa",
        "$n.baseChorobowa"
      ]
    },
    {
      "id": "baseDeductibleSocial",
      "op": "math.add",
      "args": [
        "$n.baseSocialER",
        "$n.baseSocialWC"
      ]
    },
    {
      "id": "duzySocialTotal",
      "op": "math.add",
      "args": [
        "$n.baseDeductibleSocial",
        "$n.baseFp"
      ]
    },
    {
      "id": "rawSavingsSocial",
      "op": "math.sub",
      "args": [
        "$n.duzySocialTotal",
        "$n.socialTotal"
      ]
    },
    {
      "id": "savingsMonthlySocial",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawSavingsSocial"
      ]
    },
    {
      "id": "annualRevenue",
      "op": "math.mul",
      "args": [
        "$n.checkedRevenue",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "rycAboveLow",
      "op": "logic.gt",
      "args": [
        "$n.annualRevenue",
        "$p.rycLowLimitGrosze"
      ]
    },
    {
      "id": "rycAboveMid",
      "op": "logic.gt",
      "args": [
        "$n.annualRevenue",
        "$p.rycMidLimitGrosze"
      ]
    },
    {
      "id": "rycLowOrMidTier",
      "op": "logic.if",
      "args": [
        "$n.rycAboveLow",
        {
          "int": "1"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rycTierVal",
      "op": "logic.if",
      "args": [
        "$n.rycAboveMid",
        {
          "int": "2"
        },
        "$n.rycLowOrMidTier"
      ]
    },
    {
      "id": "rycLowOrMidHealth",
      "op": "logic.if",
      "args": [
        "$n.rycAboveLow",
        "$p.ryczaltHealthMid",
        "$p.ryczaltHealthLow"
      ]
    },
    {
      "id": "rycHealthRaw",
      "op": "logic.if",
      "args": [
        "$n.rycAboveMid",
        "$p.ryczaltHealthHigh",
        "$n.rycLowOrMidHealth"
      ]
    },
    {
      "id": "rycHealth",
      "op": "math.add",
      "args": [
        "$n.rycHealthRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isRyczalt",
      "op": "logic.eq",
      "args": [
        "$in.taxForm",
        {
          "literal": "ryczalt"
        }
      ]
    },
    {
      "id": "isLiniowy",
      "op": "logic.eq",
      "args": [
        "$in.taxForm",
        {
          "literal": "liniowy"
        }
      ]
    },
    {
      "id": "healthRateBps",
      "op": "logic.if",
      "args": [
        "$n.isLiniowy",
        "$p.liniowyHealthBps",
        "$p.skalaHealthBps"
      ]
    },
    {
      "id": "revMinusCost",
      "op": "math.sub",
      "args": [
        "$n.checkedRevenue",
        "$n.checkedCost"
      ]
    },
    {
      "id": "rawHealthIncome",
      "op": "math.sub",
      "args": [
        "$n.revMinusCost",
        "$n.deductibleSocial"
      ]
    },
    {
      "id": "healthIncomeBase",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawHealthIncome"
      ]
    },
    {
      "id": "nonRycHealthRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.healthIncomeBase",
        "$n.healthRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "nonRycHealth",
      "op": "math.max",
      "args": [
        "$p.minHealthGrosze",
        "$n.nonRycHealthRaw"
      ]
    },
    {
      "id": "healthTotal",
      "op": "logic.if",
      "args": [
        "$n.isRyczalt",
        "$n.rycHealth",
        "$n.nonRycHealth"
      ]
    },
    {
      "id": "healthBaseOut",
      "op": "logic.if",
      "args": [
        "$n.isRyczalt",
        "$n.annualRevenue",
        "$n.healthIncomeBase"
      ]
    },
    {
      "id": "ryczaltTierOut",
      "op": "logic.if",
      "args": [
        "$n.isRyczalt",
        "$n.rycTierVal",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "totalGrosze",
      "op": "math.add",
      "args": [
        "$n.socialTotal",
        "$n.healthTotal"
      ]
    },
    {
      "id": "baseRawHealthIncome",
      "op": "math.sub",
      "args": [
        "$n.revMinusCost",
        "$n.baseDeductibleSocial"
      ]
    },
    {
      "id": "baseHealthIncomeBase",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.baseRawHealthIncome"
      ]
    },
    {
      "id": "baseNonRycHealthRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.baseHealthIncomeBase",
        "$n.healthRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseNonRycHealth",
      "op": "math.max",
      "args": [
        "$p.minHealthGrosze",
        "$n.baseNonRycHealthRaw"
      ]
    },
    {
      "id": "baselineHealthTotal",
      "op": "logic.if",
      "args": [
        "$n.isRyczalt",
        "$n.rycHealth",
        "$n.baseNonRycHealth"
      ]
    },
    {
      "id": "baselineTotalGrosze",
      "op": "math.add",
      "args": [
        "$n.duzySocialTotal",
        "$n.baselineHealthTotal"
      ]
    },
    {
      "id": "rawSavingTotal",
      "op": "math.sub",
      "args": [
        "$n.baselineTotalGrosze",
        "$n.totalGrosze"
      ]
    },
    {
      "id": "savingTotalGrosze",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawSavingTotal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "socialBaseGrosze",
      "ref": "$n.activeBase",
      "type": "money"
    },
    {
      "id": "emerytalnaGrosze",
      "ref": "$n.emerytalna",
      "type": "money"
    },
    {
      "id": "rentowaGrosze",
      "ref": "$n.rentowa",
      "type": "money"
    },
    {
      "id": "wypadkowaGrosze",
      "ref": "$n.wypadkowa",
      "type": "money"
    },
    {
      "id": "chorobowaGrosze",
      "ref": "$n.chorobowa",
      "type": "money"
    },
    {
      "id": "funduszPracyGrosze",
      "ref": "$n.funduszPracy",
      "type": "money"
    },
    {
      "id": "deductibleSocialGrosze",
      "ref": "$n.deductibleSocial",
      "type": "money"
    },
    {
      "id": "socialGrosze",
      "ref": "$n.socialTotal",
      "type": "money"
    },
    {
      "id": "minHealthGrosze",
      "ref": "$n.minHealthOut",
      "type": "money"
    },
    {
      "id": "healthBaseGrosze",
      "ref": "$n.healthBaseOut",
      "type": "money"
    },
    {
      "id": "ryczaltTier",
      "ref": "$n.ryczaltTierOut",
      "type": "integer"
    },
    {
      "id": "healthGrosze",
      "ref": "$n.healthTotal",
      "type": "money"
    },
    {
      "id": "totalGrosze",
      "ref": "$n.totalGrosze",
      "type": "money"
    },
    {
      "id": "duzySocialGrosze",
      "ref": "$n.duzySocialTotal",
      "type": "money"
    },
    {
      "id": "baselineHealthGrosze",
      "ref": "$n.baselineHealthTotal",
      "type": "money"
    },
    {
      "id": "baselineTotalGrosze",
      "ref": "$n.baselineTotalGrosze",
      "type": "money"
    },
    {
      "id": "savingsMonthlySocialGrosze",
      "ref": "$n.savingsMonthlySocial",
      "type": "money"
    },
    {
      "id": "savingTotalGrosze",
      "ref": "$n.savingTotalGrosze",
      "type": "money"
    },
    {
      "id": "mzpEligible",
      "ref": "$n.mzpEligible",
      "type": "boolean"
    },
    {
      "id": "mzpRevCapGrosze",
      "ref": "$n.mzpRevCap",
      "type": "money"
    },
    {
      "id": "mzpBaseGrosze",
      "ref": "$n.mzpBase",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalGrosze",
          "socialGrosze",
          "healthGrosze",
          "savingsMonthlySocialGrosze"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "forecast",
      "inputs",
      "schedule"
    ]
  },
  "privacy": {
    "storage": "none",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "PL-ZUS-2026-ULGA-MIN-HEALTH",
      "PL-ZUS-2026-PREF-NO-SICK",
      "PL-ZUS-2026-PREF-WITH-SICK",
      "PL-ZUS-2026-DUZY-NO-SICK",
      "PL-ZUS-2026-DUZY-WITH-SICK-LINIOWY",
      "PL-ZUS-2025-PREF-SKALA",
      "PL-ZUS-2026-MZP-DEFAULT-365D",
      "PL-ZUS-2026-MZP-FP-CLAMP-UP",
      "PL-ZUS-2026-MZP-OVER-120K",
      "PL-ZUS-2025-DUZY-MIN-HEALTH-FLOOR"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
