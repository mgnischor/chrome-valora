<!--
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: CHANGELOG.md
    Description: Release history and pending changes.
    Author: Miguel Nischor <miguel@nischor.com.br>

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.
-->

# Changelog

All notable changes to Valora are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Localized project credits with the installed version, author, license and repository link.
- 15 statistics calculators, including descriptive statistics, probability distributions, regression,
  confidence intervals, sample sizing and time series. The catalog now has 106 calculators.
- Frequency, residual and smoothing tables with charts and CSV export.
- 50 additional financial calculators and six CLT payroll calculators.
- 2026 employee INSS bands, monthly IRRF relief, take-home pay and gross estimates for the
  13th salary, paid leave and overtime.
- Six new calculators:
    - Selling price with taxes and commission.
    - Employee cost (CLT) and Simples Nacional tax, in a new **Brazil: payroll & taxes** group.
    - Deposit at the policy rate and dollar vs policy rate, in a new **Policy rate & exchange rate** group.
    - Real return from CDI and IPCA in the Brazilian group.
- A **details view** with:
    - Period-by-period schedules and a chart for loans, depreciation, investments and savings.
    - What-if sensitivity analysis at -20 %, -10 %, +10 % and +20 %.
    - Named scenarios saved on the device, compared side by side with the current inputs.
    - CSV export of schedules and scenarios.
- Live market rates for 21 currencies, using the ECB, the New York Fed, the Bank of England, the Bank of
  Canada, the National Bank of Poland, the BIS, the Bank of Russia, the National Bank of Ukraine, the
  Central Bank of Turkey and the Frankfurter reference rates. Each market has its own optional host
  permission; the Brazilian calculators keep using the Central Bank of Brazil.
- Pure parsers for the central banks' CSV, JSON and XML feeds, with per-market validation and caching.
- Playwright end-to-end tests that drive the built popup in Chrome, with a stand-in for the `chrome.*` APIs,
  and a dedicated Vitest configuration.
- Translation messages for the new calculators and views in all 31 languages.

### Changed

- Show the 13 Brazil-specific calculators only for Brazilian Portuguese. Keep drafts and saved
  scenarios when switching to a different language.
- Translations are loaded on demand as one chunk per language instead of being bundled into the main
  script; the build now emits ES modules with code splitting.
- The packaging check accepts the SVG namespace URI, which the popup uses to draw the schedule chart.
- The README, privacy policy and localization guide now cover the new calculators, markets, scenarios and
  browser tests.
- Playwright output directories are ignored by Git.

### Fixed

- The annual cost of a CLT employee counts paid leave once and adds the constitutional third.
- Small interest rates, long loan schedules, IRR search bounds, payback at exact maturity and rounding
  of large break-even quantities now have regression tests.
- Brazilian currency amounts with an accounting sign or parentheses parse correctly.
- Turning live rates on from Settings now downloads the market of the calculator on screen (Brazil for
  the Selic, CDI and IPCA fields, even when the display currency is the euro).
- Turning live rates off while a download is in flight now abandons the request, so a late answer cannot
  store rates, fill fields or re-enable anything.
- Loading and failure states are tracked per market, so a failure in one market no longer shows a retry
  action for another market with fresh cached rates.
- Revoking a market's host permission outside the popup now turns the live-rates setting off and clears
  the cached rates instead of leaving the toggle and the market bar inconsistent.
- Scenario comparisons and CSV exports show localized choice and category names instead of numeric codes.
- Series values in scenario CSV exports use the locale's decimal mark.
- Scenario validation rejects `NaN` and other non-finite values.
- Language changes are serialized, so the last language selected wins even when an earlier translation
  chunk finishes loading later.

## [1.0.3] - 2026-12-13

### Added

- An **accounting analysis** group and corporate-finance calculators: income statement margins, DuPont
  (3 and 5 steps), Fleuriet model, Altman Z-score and Z''-score, operating and financial leverage,
  depreciation, WACC (CAPM), EVA, free cash flow (FCFF and FCFE), bond price and duration, rate
  conversion and real rate, and SAC vs Price amortization.
- Colour-coded indicator ratings: results with an accepted reading are shown in red (bad), the normal
  colour (neutral) or green (good), with a ▼ ● ▲ mark, a tooltip explaining the rule and a legend.
- Category results with localized names and rating rules, such as the Fleuriet structure type and the
  Altman zone.
- 31 languages and 30 currencies, including right-to-left Arabic, Persian and Urdu, with runtime language
  selection and contextual translations of market terms.
- Tests for the accounting models, calculators, ratings, category messages and locale files.
- Updated English, Portuguese and Spanish READMEs.

### Changed

- Translation messages moved from the static `public/_locales` files to `src/locales/*.json` so the
  popup can switch language at runtime; the build still writes the strings Chrome reads itself to
  `_locales`.
- The extension now has 29 calculators in six groups.

## [1.0.2] - 2026-10-24

This version was only a bump of `package.json` and has no `v1.0.2` tag. The accounting and ratings work
that followed was released as 1.0.3.

## [1.0.1] - 2026-10-24

### Added

- German, French, Italian, Polish and Russian translations.
- Polish złoty (PLN) and Russian ruble (RUB), with regional currency defaults.

### Changed

- Tightened the popup spacing and narrowed the input column.
- Shortened the fallback footer text and reformatted the translation files.
- Expanded the tests to cover every locale in the JSON minifier, round-trip formatting, untranslated
  messages and the new currency suggestions.

## [1.0.0] - 2026-10-24

### Added

- Manifest V3 extension written in TypeScript, with 16 calculators in five groups:
    - Returns: ROI, CAGR, ROE and ROA.
    - Profitability and pricing: margin and markup, target-margin price, break-even point.
    - Liquidity and solvency: current, quick and cash ratios, working capital, cash conversion cycle and
      leverage.
    - Investment and financing: NPV, IRR, profitability index, payback, discounted payback, future value
      and loan payment.
    - Selic and dollar: Selic-linked fixed income, savings vs Selic, buying dollars and dollar vs Selic.
- Locale-aware number parsing for formats such as `1,234.56`, `1.234,56`, `1 234,56`, `R$ 1.500`,
  `12,5 %` and parentheses for negative values.
- Optional live rates from the Central Bank of Brazil, off by default, with an optional host permission,
  response validation, caching and timeouts.
- Settings for 14 currencies, decimal places and remembering typed inputs; drafts stay in browser memory
  and are erased when Chrome closes.
- English (US), Brazilian Portuguese and Spanish interfaces, following the browser language.
- Light and dark themes, keyboard accessibility, copy-to-clipboard results, example and reset buttons,
  and the `Ctrl+Shift+K` / `Command+Shift+K` shortcut.
- Honest handling of undefined results (`Not defined` instead of `NaN` or `Infinity`).
- Build and packaging tooling: esbuild, HTML/CSS/JSON minifiers, a dependency-free PNG icon generator,
  a reproducible zip writer and security checks for the packaged extension.
- Strict TypeScript configuration and a Vitest suite covering the parser, finance, calculators,
  validation, settings, localization, manifest and build tooling.
- Apache License 2.0, a privacy policy and English, Portuguese and Spanish READMEs.

[Unreleased]: https://github.com/mgnischor/chrome-valora/compare/v1.0.3...HEAD
[1.0.3]: https://github.com/mgnischor/chrome-valora/compare/v1.0.1...v1.0.3
[1.0.2]: https://github.com/mgnischor/chrome-valora/compare/v1.0.1...533cc7088cb42b42ad0a8de65093dd14cea869e2
[1.0.1]: https://github.com/mgnischor/chrome-valora/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/mgnischor/chrome-valora/releases/tag/v1.0.0
