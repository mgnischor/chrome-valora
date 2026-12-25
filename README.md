<!--
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: README.md
    Description: Installation, calculator reference and development guide in English.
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

# Valora – Business Calculator

**English** · [Português (Brasil)](README.pt-BR.md) · [Español](README.es-ES.md)

A Chrome (Manifest V3) extension, written in TypeScript, with business calculators for return on
investment, margins and pricing, liquidity, leverage, investment appraisal, financing and Brazilian payroll
and taxes. Everything is computed on your device.

## Features

- **Calculator availability** — All 31 languages offer 93 general calculators. To enable the 13 Brazilian market, payroll and tax calculators, select **Português (Brasil)** in Settings or use Automatic with Chrome set to `pt-BR`. Choosing BRL alone does not enable them. Switching away from a Brazilian calculator returns you to ROI and keeps your drafts and saved scenarios.
- **Project credits** — Use the information button beside Settings to see the installed version, author, license and GitHub link. Press Escape or Back to return.

- **106 calculators in nine groups**, each with its formula shown under the results:
  The table lists the original 35. See [50 additional calculators](#50-additional-calculators) · [6 — Brazilian CLT payroll](#brazilian-clt-payroll) · [15 — Statistics](#statistics).

    | Group                         | Calculators                                                                                                                                                                                                 |
    | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Returns                       | ROI · CAGR · ROE & ROA (with the equity multiplier)                                                                                                                                                         |
    | Profitability & pricing       | Margin & markup · Price for a target margin · Selling price with taxes and commission · Break-even point                                                                                                    |
    | Liquidity & solvency          | Current / quick / cash ratios and working capital · Cash conversion cycle · Leverage                                                                                                                        |
    | Accounting analysis           | Income statement margins · DuPont (3 and 5 steps) · Fleuriet model · Altman Z-score · Operating & financial leverage · Depreciation                                                                         |
    | Investment & financing        | NPV, IRR, profitability index and (discounted) payback · Future value · Loan payment · WACC (CAPM) · EVA · Free cash flow (FCFF, FCFE) · Bond price & duration · Rate conversion & real rate · SAC vs Price |
    | Policy rate & exchange rate   | Deposit at the policy rate · Dollar vs policy rate, for the currency you chose                                                                                                                              |
    | Policy rate & dollar (Brazil) | Selic-linked fixed income · Savings account vs Selic · Buying dollars · Dollar vs Selic · Real return (CDI and IPCA)                                                                                        |
    | Brazil: payroll & taxes       | Employee cost (CLT) · Simples Nacional tax                                                                                                                                                                  |

- **Numbers the way you type them** – `1,234.56`, `1.234,56`, `1 234,56`, `R$ 1.500`, `12,5%` and
  `(300)` for −300 are all understood, and ambiguous cases such as `1.234` are resolved by the active language (`src/core/parse.ts`).
- **Policy rates and dollar quotes from the central bank of your currency** (optional, off by default) – turn on
  _live rates_ and the rate fields of the market calculators fill themselves in, from the Central Bank of
  Brazil, the ECB, the Fed, the Bank of England, the Bank of Canada, the National Bank of Poland and others,
  with the BIS and the ECB reference rates for the countries whose central bank has no public feed. Chrome
  asks you to allow only the hosts of the market you use. See [Live rates](#live-rates).
- **Schedules, what-if analysis and saved scenarios** – the **More** button opens the loan, depreciation,
  investment and savings result period by period with a chart, shows how a result moves when one input changes by
  ±10 % and ±20 %, and keeps named scenarios side by side. Tables and comparisons export to CSV for a
  spreadsheet. See [Schedules, what-if and scenarios](#schedules-what-if-analysis-and-scenarios).
- **Colour-coded indicators** – results with an accepted reading are shown in red (bad), the normal colour
  (neutral) or green (good), with a small ▼ ● ▲ mark so colour is not the only cue. Hover a value to see how it
  reads, the rule behind it and a legend. See [Indicator ratings](#indicator-ratings).
- **Honest results** – anything that cannot be computed (a zero divisor, an IRR that does not exist, a
  payback that is never reached) is shown as _Not defined_ instead of `NaN`, `Infinity` or a made-up
  number. Fields that are used as divisors reject zero up front.
- **Exact conventions** – ROI, margin and markup are different things and are labelled as such;
  percentages are typed as percentages and stored as fractions; the break-even point rounds up to whole
  units without floating-point noise.
- **Display options** – 30 currencies (or none), 0–4 decimal places for percentages and ratios, and a
  currency symbol that follows your locale.
- **Copy results** – copies the calculator's name, your inputs and the results as plain text.
- **Example / Reset** – fill a calculator with sample figures to see how it works, or clear it.
- **Remembers what you typed** (optional, on by default) – kept in browser memory only and erased when
  Chrome closes. Scenarios are saved only when you ask, on your device. See [Privacy](#privacy).
- **Roomy popup** that uses the full 640 × 400 px an extension popup can have.
- **Localized in 31 languages**, from English and Brazilian Portuguese to Hindi, Arabic (right-to-left),
  Japanese and Hausa. The language follows the browser by default and can be changed in the settings. The
  translations are contextual: the Brazilian _Selic_ becomes the policy rate of each language's main market
  (_taux directeur_, _Leitzins_, repo rate, 政策金利 …). See [Localization](#localization) and
  [`docs/localization.md`](docs/localization.md).
- **Light / dark theme**, keyboard accessible, no analytics, and no network access unless you turn on
  live rates.
- Open the popup with `Ctrl+Shift+K` (`Command+Shift+K` on macOS); rebind it at
  `chrome://extensions/shortcuts`.

## Statistics

Choose one of the 15 **Statistics** calculators and click **Example**. Paste up to 120 observations per list, one per line or separated by semicolons. For example, `2.5; 4; 4; 5.5` has mean, median and mode equal to 4. Paired observations match by position.

Open **More → Table** to inspect and export frequencies, regression residuals or the smoothed series where available. Enter percentages in % fields (95 for 95%). Probabilities, proportions and the coefficient of variation are fractions (0.25 means 25%).

| Calculator | Results | Formulas |
| --- | --- | --- |
| Summary and frequencies | Mean · Median · Unique mode · Observations · Sum · Minimum · Maximum · Range | $`\bar{x}=\frac{\sum x}{n},\quad Q_2=P_{50},\quad f_i=\frac{n_i}{n},\quad R=\max-\min`$ |
| Variance and standard deviation | Standard deviation (σ) · Variance (σ²) · Sample standard deviation · Sample variance · Coefficient of variation · Median absolute deviation | $`S=\sum(x-\bar{x})^2,\quad \sigma^2=\frac{S}{n},\quad s^2=\frac{S}{n-1},\quad \mathrm{CV}=\frac{\sigma}{\bar{x}},\quad \mathrm{MAD}=P_{50}(\lvert x-Q_2\rvert)`$ |
| Percentiles, quartiles and outliers | Percentile value · First quartile · Median · Third quartile · Interquartile range · Lower bound · Upper bound · Outliers | $`h=1+(n-1)p,\quad \mathrm{IQR}=Q_3-Q_1,\quad [Q_1-1.5\,\mathrm{IQR},\ Q_3+1.5\,\mathrm{IQR}]`$ |
| Weighted mean | Weighted mean · Sum of weights · Variance (σ²) · Standard deviation (σ) | $`\mu=\frac{\sum wx}{\sum w},\quad \sigma^2=\frac{\sum w(x-\mu)^2}{\sum w}`$ |
| Geometric, harmonic and quadratic means | Geometric mean · Harmonic mean · Root mean square · Mean | $`G=\exp\left(\frac{\sum\ln x}{n}\right),\quad H=\frac{n}{\sum(1/x)},\quad \mathrm{RMS}=\sqrt{\frac{\sum x^2}{n}}`$ |
| Skewness and kurtosis | Skewness · Excess kurtosis · Adjusted skewness · Adjusted excess | $`z=\frac{x-\bar{x}}{\sigma},\quad g_1=\frac{\sum z^3}{n},\quad g_2=\frac{\sum z^4}{n}-3,\quad G_1=\frac{g_1\sqrt{n(n-1)}}{n-2},\quad G_2=\frac{(n-1)[(n+1)g_2+6]}{(n-2)(n-3)}`$ |
| Correlation and covariance | Pearson correlation · Spearman correlation · Population covariance · Sample covariance · Determination (R²) | $`S_{xy}=\sum(x-\bar{x})(y-\bar{y}),\quad r=\frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}},\quad \rho=r(\operatorname{rank} X,\operatorname{rank} Y)`$ |
| Simple linear regression | Predicted Y · Slope · Intercept · Determination (R²) · Sum of squared errors · Root mean squared error | $`\hat{y}=a+bx,\quad b=\frac{S_{xy}}{S_{xx}},\quad a=\bar{y}-b\bar{x},\quad \mathrm{SSE}=\sum(y-\hat{y})^2,\quad \mathrm{RMSE}=\sqrt{\frac{\mathrm{SSE}}{n}}`$ |
| Normal distribution and z-score | Z-score · P(X ≤ x) · P(X ≥ x) · Two-tailed probability · Density f(x) | $`z=\frac{x-\mu}{\sigma},\quad P(X\leq x)=\Phi(z),\quad f(x)=\frac{\exp(-z^2/2)}{\sigma\sqrt{2\pi}}`$ |
| Binomial distribution | P(X = k) · P(X ≤ k) · P(X ≥ k) · Mean · Variance (σ²) · Standard deviation (σ) | $`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k},\quad \mu=np,\quad \sigma^2=np(1-p)`$ |
| Poisson distribution | P(X = k) · P(X ≤ k) · P(X ≥ k) · Mean · Variance (σ²) · Standard deviation (σ) | $`P(X=k)=\frac{\exp(-\lambda)\lambda^k}{k!},\quad \mu=\sigma^2=\lambda`$ |
| One-sample t-test and mean interval | Mean · Standard error · Lower bound · Upper bound · t statistic · Degrees of freedom · Two-sided p-value · Critical t | $`\mathrm{SE}=\frac{s}{\sqrt{n}},\quad t=\frac{\bar{x}-\mu_0}{\mathrm{SE}},\quad \mathrm{CI}=\bar{x}\pm t^*\mathrm{SE},\quad p=2P(T\geq\lvert t\rvert)`$ |
| Wilson interval for a proportion | Observed proportion · Lower bound · Upper bound · Critical z | $`\hat{p}=\frac{k}{n},\quad \mathrm{CI}=\frac{\hat{p}+z^2/(2n)\pm z\sqrt{\hat{p}(1-\hat{p})/n+z^2/(4n^2)}}{1+z^2/n}`$ |
| Sample size for a proportion | Required sample size · Unlimited population · Critical z | $`n_0=\frac{z^2p(1-p)}{e^2},\quad n=\left\lceil\frac{Nn_0}{N+n_0-1}\right\rceil,\quad N=0\Rightarrow\lceil n_0\rceil`$ |
| Moving average and exponential smoothing | Moving average · Exponential smoothing | $`\mathrm{MA}_t=\frac{\sum_{i=0}^{m-1}x_{t-i}}{m},\quad S_1=x_1,\quad S_t=\alpha x_t+(1-\alpha)S_{t-1}`$ |

Population variance divides by n and sample variance by n−1. A mode appears only for a unique repeated maximum frequency. Constant data preclude correlation and t-testing. Regression requires variation in X. Binomial trials are limited to 10,000. Poisson λ and k range from 0 to 10,000. Confidence is capped at 99.99%. Sample size uses a normal approximation with rounding up after finite population correction.

References · [R — quantiles](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html) · [NIST — Student t](https://itl.nist.gov/div898/handbook/eda/section3/eda352.htm) · [NIST — Wilson](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

[statistics.ts](src/core/statistics.ts) · [distributions.ts](src/core/distributions.ts) · [statistics.test.ts](tests/statistics.test.ts)

## Brazilian CLT payroll

All six calculators use Brazilian reais (BRL). Monthly 2026 estimates assume one ordinary CLT job, fully taxable fixed pay and one payment per month. They exclude alimony, concurrent jobs, variable pay averages and special collective bargaining terms.

- **Take-home pay · CLT 2026** — The employer deposits 8% FGTS. Other deductions reduce take-home pay without changing tax bases.
- **Employee INSS · 2026** — Applies 7.5%, 9%, 12% and 14% progressively up to R$8,475.55, truncating each band to two decimals. Maximum contribution of R$988.07.
- **Monthly IRRF · 2026** — Uses the larger of R$607.20 and INSS plus R$189.59 per dependent, capped at gross pay. Gross income determines relief, which eliminates tax up to R$5,000 and tapers off by R$7,350. Withholdings up to R$10 are waived.
- **Proportional 13th salary · CLT** — Gross salary × eligible months ÷ 12. Count months with at least 15 days of service.
- **Vacation pay · CLT** — Salary ÷ 30 × days of leave, plus the statutory third. Gross, excluding conversion of leave to cash.
- **Overtime · CLT** — Salary ÷ monthly divisor × (1 + premium) × decimal hours. Adjust the divisor to the work schedule. Minimum premium of 50%. Gross amount before indirect effects.

With R$6,000 gross, one dependent and R$150 in other deductions, the example gives R$641.50 INSS, R$332.97 IRRF and **R$4,875.53 take-home pay**.

Official sources · [INSS](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal/tabela-de-contribuicao-mensal) · [eSocial](https://www.gov.br/esocial/pt-br/empresas/perguntas-frequentes/historico-de-perguntas-frequentes) · [Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026) · [Lei 9.430, art. 67](https://planalto.gov.br/ccivil_03/leis/l9430compilada.htm) · [FGTS](https://www.fgts.gov.br/Paginas/subpaginas/recolhimento-empregado.aspx) · [Ministério do Trabalho](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/perguntas-frequentes) · [13º](https://www.gov.br/esocial/pt-br/centrais-de-conteudo/legislacao/empresas/sei_me-11826535-nota-tecnica.pdf) · [Férias](https://portalfat.trabalho.gov.br/programas-e-acoes-2/programa-de-protecao-do-emprego-ppe/perguntas-frequentes/ferias-anuais-e-coletivas/)

[src/core/payroll.ts](src/core/payroll.ts) · [tests/payroll.test.ts](tests/payroll.test.ts)

## 50 additional calculators

Choose a calculator and click **Example** to try it. The letters in the formulas follow the input order. Enter 10 for 10%. Use the same currency and reporting period throughout.

Annual payments occur at year-end unless specified. Perpetuities start in one year. EV uses market capitalization plus financial debt less cash. EBITDA equals EBIT plus depreciation and amortization. Turnover of payables uses cost of sales as a proxy for purchases.

Definitions · [src/core/metrics.ts](src/core/metrics.ts) · [tests/metrics.test.ts](tests/metrics.test.ts)

### Investment & financing

| Calculator | Inputs (A, B, …) | Formula |
| --- | --- | --- |
| Simple interest | Initial amount · Annual interest rate · Years | $`A \times B \times C`$ |
| Present value of a lump sum | Future value · Annual interest rate · Years | $`A \div (1 + B)^C`$ |
| Present value of end-of-year deposits | Annual payment · Annual interest rate · Years | $`A \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| Present value of start-of-year deposits | Annual payment · Annual interest rate · Years | $`A \times (1 + B) \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| Future value of start-of-year deposits | Annual payment · Annual interest rate · Years | $`A \times (1 + B) \times [(1 + B)^C - 1] \div B \quad B = 0 \rightarrow A \times C`$ |
| Annual deposit for a savings goal | Future value · Annual interest rate · Years | $`A \times B \div [(1 + B)^C - 1] \quad B = 0 \rightarrow A \div C`$ |
| Annual capital recovery | Initial amount · Annual interest rate · Years | $`A \times B \div [1 - (1 + B)^{-C}] \quad B = 0 \rightarrow A \div C`$ |
| Level perpetuity | Annual payment · Annual interest rate | $`A \div B`$ |
| Growing perpetuity | Annual payment · Annual interest rate · Annual payment growth | $`A \div (B - C), B > C`$ |
| Time to double (years) | Annual interest rate | $`\ln(2) \div \ln(1 + A)`$ |

### Returns

| Calculator | Inputs (A, B, …) | Formula |
| --- | --- | --- |
| Enterprise value (EV) | Market capitalization · Financial debt · Cash & equivalents | $`A + B - C`$ |
| EV / EBITDA | Market capitalization · Financial debt · Cash & equivalents · EBIT · Depreciation & amortization | $`(A + B - C) \div (D + E)`$ |
| EV / Sales | Market capitalization · Financial debt · Cash & equivalents · Net revenue | $`(A + B - C) \div D`$ |
| Price / Earnings | Market capitalization · Net income | $`A \div B`$ |
| Price / Book value | Market capitalization · Shareholders' equity | $`A \div B`$ |
| Price / Sales | Market capitalization · Net revenue | $`A \div B`$ |
| FCFE yield | Free cash flow to equity (FCFE) · Market capitalization | $`A \div B`$ |
| FCFF yield on EV | Free cash flow to the firm (FCFF) · Market capitalization · Financial debt · Cash & equivalents | $`A \div (B + C - D)`$ |
| Residual equity income | Net income · Shareholders' equity · Cost of equity (Ke) | $`A - B \times C`$ |
| Return on capital employed | EBIT · Total assets · Current liabilities | $`A \div (B - C)`$ |

### Liquidity & solvency

| Calculator | Inputs (A, B, …) | Formula |
| --- | --- | --- |
| Net debt | Financial debt · Cash & equivalents | $`A - B`$ |
| Net debt / EBITDA | Financial debt · Cash & equivalents · EBIT · Depreciation & amortization | $`(A - B) \div (C + D)`$ |
| Financial debt / Assets | Financial debt · Total assets | $`A \div B`$ |
| Equity ratio | Shareholders' equity · Total assets | $`A \div B`$ |
| Current share of liabilities | Current liabilities · Total liabilities | $`A \div B`$ |
| Non-current asset coverage | Permanent funds · Non-current assets | $`A \div B`$ |
| Cash / Financial debt | Cash & equivalents · Financial debt | $`A \div B`$ |
| Working capital / Sales | Working capital · Net revenue | $`A \div B`$ |
| Defensive interval (days) | Cash & equivalents · Accounts receivable · Days in the period · Cost of goods sold · Operating expenses | $`(A + B) \times C \div (D + E)`$ |
| Cash runway (days) | Cash & equivalents · Days in the period · Operating expenses | $`A \times B \div C`$ |

### Accounting analysis

| Calculator | Inputs (A, B, …) | Formula |
| --- | --- | --- |
| Receivables turnover | Net revenue · Average receivables | $`A \div B`$ |
| Payables turnover (COGS) | Cost of goods sold · Average payables | $`A \div B`$ |
| Operating cycle (days) | Average inventory · Cost of goods sold · Average receivables · Net revenue · Days in the period | $`(A \div B + C \div D) \times E`$ |
| Gross margin return on inventory | Net revenue · Cost of goods sold · Average inventory | $`(A - B) \div C`$ |
| Invested capital turnover | Net revenue · Invested capital | $`A \div B`$ |
| Equity turnover | Net revenue · Shareholders' equity | $`A \div B`$ |
| CapEx intensity | Capital expenditure (CapEx) · Net revenue | $`A \div B`$ |
| Net reinvestment rate | Capital expenditure (CapEx) · Depreciation & amortization · Increase in working capital · NOPAT | $`(A - B + C) \div D`$ |
| Retained earnings / Assets | Retained earnings · Total assets | $`A \div B`$ |
| Interest tax shield | Interest expense · Income tax rate | $`A \times B`$ |

### Profitability & pricing

| Calculator | Inputs (A, B, …) | Formula |
| --- | --- | --- |
| Total contribution margin | Units sold · Selling price · Variable cost per unit | $`A \times (B - C)`$ |
| Operating profit at sales volume | Units sold · Selling price · Variable cost per unit · Fixed costs | $`A \times (B - C) - D`$ |
| Margin of safety | Net revenue · Variable costs · Fixed costs | $`1 - C \div (A - B)`$ |
| Unit price for target profit | Target profit · Fixed costs · Units sold · Variable cost per unit | $`(A + B) \div C + D`$ |
| Maximum cost at target margin | Selling price · Target margin · Commission on the sale price · Taxes on the sale price | $`A \times (1 - B - C - D)`$ |
| Fixed cost budget for target profit | Net revenue · Variable costs · Target profit | $`A - B - C`$ |
| Sales commission amount | Units sold · Selling price · Commission on the sale price | $`A \times B \times C`$ |
| Unit proceeds after taxes and commission | Selling price · Taxes on the sale price · Commission on the sale price | $`A \times (1 - B - C)`$ |
| Unit cost including fixed costs | Variable cost per unit · Fixed costs · Units sold | $`A + B \div C`$ |
| FCFF margin | Free cash flow to the firm (FCFF) · Net revenue | $`A \div B`$ |

## Install (from source)

The extension requires Chrome 116 or later. For development, use Node.js 24 and npm.
Vitest 5 (package-lock.json) — Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`.

```bash
npm ci
npm run build
```

Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the
`dist/` folder.

## Development

| Command             | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `npm run build`     | Production build into `dist/`: JS, HTML, CSS and JSON minified |
| `npm run package`   | Build, verify and zip into `release/valora-<version>.zip`      |
| `npm run watch`     | Rebuild on change (unminified, inline source maps)             |
| `npm run typecheck` | Run `tsc --noEmit` in strict mode                              |
| `npm test`          | Run the unit tests (Vitest)                                    |
| `npm run test:e2e`  | Build and run the browser tests in Chrome (Playwright)         |
| `npm run icons`     | Regenerate `public/icons/*.png` (dependency-free generator)    |
| `npm run check`     | Typecheck, test and build                                      |

After a rebuild, press the reload button on the extension's card in `chrome://extensions`.

The browser tests (`e2e/`) drive the built popup in the Chrome that is installed on the machine, so nothing
has to be downloaded; set `PW_CHANNEL` to use another channel (`chrome-beta`, `msedge`) or an empty value
for Playwright's own Chromium (`npx playwright install chromium`). They serve `dist/` with a small stand-in for the `chrome.*` APIs
(`e2e/stub.js`), check the layout of the calculators available in each of the 31 languages (including right-to-left), and
exercise live rates by country with the central banks' answers mocked, the schedule, what-if and scenarios
views and the CSV export.

### Project layout

```
public/                 Static files copied to dist/ (manifest, HTML, CSS, icons)
scripts/                Build tooling: build, package, minify, zip, icon generator and manifest locales
src/locales/            Translations: 31 languages, one JSON file each (en_US is the source)
src/core/               Pure, DOM-free logic: parser, finance math, Brazilian rules, calculators, validation
src/shared/             Settings, draft, formatting, i18n, central bank feeds and markets, scenarios, CSV
src/popup/              Popup UI, and the details view (schedule, what-if, scenarios)
docs/                   Chrome Web Store answers, privacy policy and localization notes
tests/                  Vitest unit tests for core/, shared/, the locales, the manifest and the build
e2e/                    Playwright browser tests of the built popup
```

## Design notes

### A calculator is data plus one function

Each entry of `src/core/calculators.ts` declares its input fields (kind, limits, default, example), its
outputs (kind) and a pure `calculate` function. The popup builds the form, the validation messages, the
results and the copy-to-clipboard text from that description, so the UI has no per-calculator code.
`readInputs` validates the typed text field by field; `evaluate` runs the calculator and maps every
output that is not a finite number to `null`.

### The core knows nothing about languages or display

The calculators return numbers and a _kind_ (`currency`, `percent`, `ratio`, `multiple`, `number`,
`days`); validation reports error _codes_. Labels, units, locale-specific number formats and error
messages are produced by `src/shared/` and the popup.

### Rates are fractions

`12.5 %` is typed by the user and stored as `0.125`. All the maths in `src/core/finance.ts` uses
fractions per period, so the same functions serve a yearly CAGR and a monthly loan.

### IRR

IRR is the rate at which NPV is zero. For an initial outlay followed by nonnegative flows, Valora uses bisection across the representable range of growth factors. Mixed-sign flows can have several roots. A logarithmic scan from roughly −99.9% to +109,500% refines sign changes by bisection and selects the detected root closest to zero. Closely spaced or repeated roots may go undetected.

### Payback

The (discounted) payback interpolates linearly inside the period in which the cumulative cash flow turns
non-negative, for example 2.5 periods when half of the third period's cash flow is needed. It is `null`
when the investment is not recovered within the cash flows given.

### Number parsing

When both `.` and `,` appear, the last one is the decimal mark. When only one kind appears more than
once it is a thousands separator. When it appears once, it is the decimal mark unless it is the
_other_ locale's separator followed by exactly three digits and a leading group of one to three digits
(so `1.234` is 1,234 in Brazil and 1.234 in the United States, while `1.5` is 1.5 everywhere). Lists of
cash flows are separated by new lines or semicolons, never by commas, which are decimal marks in many
locales.

### Live rates

`src/shared/market.ts` is the only code that touches the network, using the feeds of `src/shared/sources.ts`
and the registry of `src/shared/markets.ts`. It runs only after the user turns on **live rates** and Chrome
grants the optional host permissions of the market in use.

- **One market per currency.** The market follows the currency chosen in the settings (the 21 currencies of
  `MARKETS` have one). The Brazilian calculators always use Brazil, whatever the currency, so a user of the
  euro can still use them; the other calculators use the policy rate and the dollar quote of their own currency.
- **The central bank's own feed where there is one:**

    | Market         | Policy rate                                                                    | Dollar quote                          |
    | -------------- | ------------------------------------------------------------------------------ | ------------------------------------- |
    | Brazil         | BCB: Selic target (SGS 432), and the CDI (4389) and IPCA 12 months (13522)     | BCB: commercial dollar (SGS 1)        |
    | Euro area      | ECB: deposit facility rate                                                     | ECB: EXR USD/EUR, inverted            |
    | United States  | New York Fed: effective federal funds rate                                     | (the dollar itself)                   |
    | United Kingdom | Bank of England: Bank Rate (IUDBEDR)                                           | Bank of England (XUDLUSS), inverted   |
    | Canada         | Bank of Canada: overnight rate target                                          | Bank of Canada (FXUSDCAD)             |
    | Poland         | NBP: reference rate (XML)                                                      | NBP: table A mid rate                 |
    | Russia         | BIS                                                                            | Bank of Russia (daily XML)            |
    | Ukraine        | none (type it)                                                                 | NBU                                   |
    | Turkey         | BIS                                                                            | CBTR (`today.xml`)                    |
    | Other markets  | BIS (`WS_CBPOL`), which republishes the policy rate of dozens of central banks | ECB reference rates, from Frankfurter |

    A currency without a public feed (the Bangladeshi taka, the naira…) has no market, and the fields are typed.

- **Parsers are pure.** Each feed has a URL builder and a parser (`sources.ts`) that read CSV, JSON or XML; the
  tests feed them answers captured from the real services and every kind of garbage.
- **Only the hosts of the market in use.** `marketOrigins` gives the permission to request when the user
  turns live rates on or presses **Fetch rates**; Chrome asks again for another market. `tests/markets.test.ts`
  fails if the manifest, the content security policy and the registry disagree about the hosts, and
  `npm run package` fails if the bundled code mentions any other web address.
- **Future-dated values:** the Selic series is published with dates ahead of time (the target decided at a
  Copom meeting applies from a later date). The requests end today, and `latestUntil` also ignores anything dated
  after today, then takes the newest remaining observation.
- **Validation:** a response is accepted only if it is well formed and the figure is plausible (a policy rate
  from −5 % to 300 %, a quote above 0, inflation from −50 %). Anything else is discarded, never used. One
  feed failing leaves its figure empty and keeps the others.
- **Cache:** the last good download of each market is kept in `chrome.storage.local` for 15 minutes, and for
  offline use.
- **Filling fields:** a field marked with a `source` in `src/core/calculators.ts` is filled in when it is empty:
  `selic`, `usdBrl`, `cdi` and `ipca` from Brazil, `policyRate` and `usdRate` from the chosen currency. The **Use
  rates** button overwrites the fields. Fields the user has typed in are never changed behind their back.
- **Turning it off** removes every permission and deletes the downloaded figures. If a permission is revoked in
  `chrome://extensions`, the bar offers to ask again.

### Schedules, what-if analysis and scenarios

- **Schedules.** A calculator can declare a `schedule` function (`src/core/schedules.ts`) that spells its
  result out period by period: the payments of a loan (Price table), Price and SAC side by side, the
  depreciation of every year, the cash flows of an investment with their present values, and the growth of a
  deposit. Column headings are shared messages (`col_<id>`), a line chart draws one column, and tables longer
  than 720 rows are not produced.
- **What-if analysis.** `sensitivity` (`src/core/sensitivity.ts`) recalculates a result with one numeric
  input at ±10 % and ±20 %, keeping the others fixed; a changed input that the field would not accept gives an
  empty result instead of a wrong one.
- **Scenarios.** The inputs of a calculator can be saved under a name (up to six per calculator, in
  `chrome.storage.local`, as numbers so they do not depend on the language), compared side by side with the
  current inputs, loaded back or deleted.
- **CSV.** Schedules and scenario comparisons export as CSV with a byte order mark, semicolons and decimal
  commas where the language writes them, integers without rounding and fractions with up to 15 significant digits, and a leading apostrophe on text that a
  spreadsheet would run as a formula.

### The Brazilian calculators

They follow Brazilian conventions, simplified for planning (`src/core/brazil.ts`):

- Rates are annual, on a 252 business-day basis, and a product paying "110 % of the Selic" pays 110 % of
  the _daily_ rate, which is not 110 % of the annual rate. A month is 21 business days.
- Income tax follows the regressive table: 22.5 % up to 180 days, 20 % up to 360, 17.5 % up to 720 and
  15 % beyond, with an average month of 365 ÷ 12 days (so six months is 183 days, in the 20 % bracket).
  Products such as LCI and LCA are exempt.
- The savings account pays 0.5 % a month while the Selic target is above 8.5 % a year, and 70 % of the
  Selic otherwise (Law 12,703/2012). The Transfer Rate (TR) is taken as zero.
- _Dollar vs Selic_ compares both sides before taxes, and finds the dollar quote at which holding dollars
  ties with the Selic. It assumes the dollar investment yields the rate you enter, in dollars.
- _Buying dollars_ puts the bank's spread on the exchange rate and the IOF on top of the operation, so
  the dollars received are $`\frac{\text{reais}}{\text{rate}\times(1+\text{spread})\times(1+\text{IOF})}`$.

- _Real return_ takes the IPCA out of the net yield of a product that pays a share of the CDI.
- _Employee cost (CLT)_ uses $`\text{salary}\times(1+\frac{1}{12}+\frac{1}{36})\times(1+\text{charges})+\text{benefits}`$. The 12 salaries cover paid leave. The 13th salary and vacation bonus are spread over the year. Enter applicable charges, which default to zero and exclude benefits in this model.
- _Simples Nacional_ finds the band of the twelve-month revenue in the annex and applies
  $`\frac{\mathrm{RBT12}\times\text{nominal rate}-\text{deduction}}{\mathrm{RBT12}}`$ to the month's revenue. The tables are those of Complementary
  Law 123/2006; the first five bands of every annex join up (a test checks it), and above R$ 3.6 million ICMS
  and ISS are paid outside the Simples.

The rates and rules change over time: the tax tables, the savings rule and the IOF rates are the user's to
check. The IOF and the spread are inputs, not defaults. The calculators of the _Policy rate & exchange rate_
group use the same maths with a flat tax rate and the policy rate of the currency you chose.

### Accounting models

`src/core/accounting.ts` holds the models. Each one is a pure function with known-answer tests.

- **Fleuriet** – CDG = permanent funds − non-current assets; NCG = operating current assets − operating
  current liabilities; T = CDG − NCG. The type (I to VI) comes from the signs of the three figures, and zero
  counts as positive. Defining T as CDG − NCG assumes a balanced balance sheet.
- **DuPont** – 3 steps (margin × asset turnover × equity multiplier) and 5 steps (tax burden × interest burden ×
  operating margin × asset turnover × equity multiplier). A factor that would divide by zero, such as the tax
  burden when EBT is 0, is shown as _Not defined_.
- **Altman** – the original Z-score (cut-offs 1.81 and 2.99) and the Z″-score for emerging markets (4.35 and
  5.85), both from the same inputs. The equity value is the market value for listed companies and the book
  value otherwise.
- **Depreciation** – straight line, double declining balance (never below the salvage value, with no switch to
  straight line) and sum of the years' digits.
- **Income statement** – a loss pays no tax, and is not turned into a refund.
- **Bonds** are priced on a coupon date, without accrued interest. **SAC and Price** use the annual rate ÷ 12,
  like the loan calculator. The remaining calculators (leverage degrees, WACC with CAPM, EVA, free cash flow,
  rate conversion) use textbook formulas.

### Indicator ratings

An output can carry a `rating` rule in `src/core/calculators.ts`, and `evaluate` turns it into `bad`, `neutral`
or `good` (`src/core/rating.ts`). There are three kinds of rule:

- **Bands** – two limits and a direction. With more-is-better, a value below the first limit is bad, one above the
  second is good and anything between them, limits included, is neutral. Less-is-better is the mirror image.
  Two equal limits make a sign test (a loss is bad, a profit is good).
- **Against an input** – a limit can be the id of an input field, so the IRR is compared with the discount rate
  that the user entered.
- **Categories** – a Fleuriet type or an Altman zone is mapped to a rating.

The limits are rules of thumb, and what is healthy varies by industry, which the legend says. Outputs without a
rule (a price, a payment, a duration) keep the normal colour.

| Indicator                      | Bad             | Neutral         | Good            |
| ------------------------------ | --------------- | --------------- | --------------- |
| Current ratio                  | < 1             | 1 – 1.5         | > 1.5           |
| Quick ratio                    | < 0.8           | 0.8 – 1         | > 1             |
| Cash ratio                     | < 0.2           | 0.2 – 0.5       | > 0.5           |
| Debt-to-equity                 | > 2             | 1 – 2           | < 1             |
| Interest coverage              | < 1.5           | 1.5 – 3         | > 3             |
| Cash conversion cycle          | > 60 days       | 0 – 60 days     | < 0 days        |
| ROE                            | < 0 %           | 0 – 10 %        | > 10 %          |
| ROA                            | < 0 %           | 0 – 5 %         | > 5 %           |
| Altman Z                       | < 1.81          | 1.81 – 2.99     | > 2.99          |
| Altman Z″                      | < 4.35          | 4.35 – 5.85     | > 5.85          |
| Fleuriet type                  | IV, V, VI       | III             | I, II           |
| Profit, margin, NPV, EVA, FCF… | < 0             | 0               | > 0             |
| IRR                            | < discount rate | = discount rate | > discount rate |
| Profitability index            | < 1             | 1               | > 1             |

### Permissions

| Permission                                   | Why                                                                                 |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| `storage`                                    | Remember your options and scenarios, and hold what you typed in memory only         |
| Optional hosts: the central bank feeds above | Download policy rates and dollar quotes, only if you turn on live rates, per market |

The optional hosts are `api.bcb.gov.br`, `data-api.ecb.europa.eu`, `markets.newyorkfed.org`,
`www.bankofengland.co.uk`, `www.bankofcanada.ca`, `api.nbp.pl`, `static.nbp.pl`, `stats.bis.org`, `www.cbr.ru`,
`bank.gov.ua`, `www.tcmb.gov.tr` and `api.frankfurter.dev`.

No required host permissions, no content scripts and no service worker. The extension has nothing to do
while the popup is closed. `tests/manifest.test.ts` fails if a permission is added without a matching
justification in `docs/chrome-web-store.md`, and checks that the content security policy allows
connections to those origins and no other. `npm run package` also fails if the bundled code mentions
any web address outside the origins the manifest allows.

### Privacy

The figures you type are used to compute the results and are discarded when the popup closes, unless you
leave **Remember what I typed while the browser is open** on. In that case they live in
`chrome.storage.session`: browser memory only, never written to disk, erased when Chrome closes, and
deleted immediately when you turn the option off. Only your display options (language, currency, decimals,
last calculator, whether live rates are on) are persisted, through `chrome.storage.sync`, so they follow
your Chrome profile. Scenarios exist only when you save them, in `chrome.storage.local` (not synced), until
you delete them. The extension makes no network requests unless you turn on live rates, and those
requests carry nothing about you. See [`docs/privacy-policy.md`](docs/privacy-policy.md).

### Not financial advice

The results are mathematical estimates from textbook formulas. Apart from the Brazilian income tax of
fixed income and the Simples Nacional tables, which are those in force when this was written, they ignore
taxes, fees, inflation and risk, and downloaded rates can be delayed or revised. Check important decisions with a qualified professional.

### Localization

The popup is translated into 31 languages: English, Chinese (Simplified and Traditional), Spanish, Hindi,
Bengali, Portuguese (Brazil), Russian, Japanese, Punjabi, Marathi, Telugu, Turkish, Korean, French, German,
Vietnamese, Tamil, Urdu, Javanese, Italian, Arabic, Gujarati, Persian, Bhojpuri, Hausa, Kannada,
Indonesian, Polish, Malayalam and Ukrainian. By default the language follows the browser's UI language, and
the settings let you choose another one, which `chrome.i18n` cannot do. For that reason the translations are
bundled into the extension and looked up by `src/shared/i18n.ts`, using the same message format as Chrome
(`$1` and `$NAME$` placeholders). Browser languages are matched to the closest translation: `pt-PT` uses
Brazilian Portuguese, `es-419` uses Spanish, `zh-TW`/`zh-HK` use Traditional Chinese, any other Chinese
uses Simplified, and everything else falls back to English.

- **Messages** live in `src/locales/<code>.json`, in the format of Chrome's `messages.json`. English
  (`en_US`) is the source; the other files must define the same keys and placeholders.
- **Chrome's own strings** (name, description, toolbar tooltip, shortcut label) come from `_locales`. The
  build generates those folders from `src/locales`, but only for the 26 languages Chrome supports. Punjabi,
  Urdu, Javanese, Bhojpuri and Hausa have no Chrome UI language, so Chrome's extension page shows English
  for them. The extension itself is fully translated.
- **Contextual translation.** The text is adapted to each market instead of translated word for word. The
  Selic rate is called the policy rate of the language's main market (_taux directeur_, _Leitzins_,
  _ключевая ставка_, repo rate, _政策金利_, …); Brazilian products and taxes without an equivalent (_CDB_,
  _LCI_, _poupança_, _IOF_) keep their names and are explained in the same sentence.
  [`docs/localization.md`](docs/localization.md) lists the term used in each language.
- **Static popup text** is localized at startup, and again whenever the language changes, by
  `applyTranslations` in `src/shared/i18n.ts`, through `data-i18n` attributes in the HTML. Messages built in
  code use `t("key", substitutions)`. Keys are type-checked against `en_US.json`, and `src/shared/catalog.ts`
  is typed so that a language missing a message fails to compile.
- **Right-to-left languages** (Arabic, Persian, Urdu) set `dir="rtl"` on the page and mirror the layout.
  Number fields, formulas and result values stay left-to-right.
- **Calculator texts follow a naming convention**, built in `src/shared/labels.ts`: `calc_<id>_name`,
  `calc_<id>_desc`, `calc_<id>_formula`, `field_<id>_<field>`, `out_<id>_<output>`,
  `choice_<id>_<field>_<value>` and `group_<group>`. The compiler cannot check these keys, so
  `tests/i18n.test.ts` verifies that every calculator, field, output and choice has a message in every
  locale, and that no message is unused.
- **Numbers and currencies** are formatted with `Intl.NumberFormat` in the active language, always with
  Latin digits so that results match the formulas and can be read back. The parser also accepts native digits
  (Arabic-Indic, Persian, Devanagari, Bengali, full-width…), Indian grouping (`12,34,567`) and Arabic
  decimal and thousands marks. Currency suggestions follow the language and region.
- **Adding a language:** copy `src/locales/en_US.json` to `src/locales/<code>.json` and translate every
  `message` (keep the `placeholders` blocks as they are); add one entry to `LOCALES` in
  `src/shared/locales.ts` (code, name in that language, language tag, direction); add the import and the
  entry to `src/shared/catalog.ts`. If Chrome supports the language as a UI language, also add its code to
  `MANIFEST_LOCALES` in `scripts/manifest-locales.mjs`. The tests then check that the new file has the same
  keys and placeholders as English, that it is translated and not a copy, that the Brazilian product names
  are kept, that no message is unused and that the description stays within the Web Store limit of 132
  characters.
- **Testing a language:** pick it in the settings, or start Chrome with `--lang=pt-BR` to test the
  automatic choice.
- **Review status:** the translations have not been reviewed by native speakers; see
  [`docs/localization.md`](docs/localization.md).

### Adding a calculator

1. Add an entry to `src/core/calculators.ts` (fields, outputs, `calculate`) and to the `CALCULATORS`
   list. Reuse the functions of `src/core/finance.ts` where you can, and add known-answer tests to
   `tests/calculators.test.ts`.
2. Add its messages to every locale, following the naming convention above (`npm test` lists what is
   missing).
3. Run `npm run check`.

## License

Apache License 2.0. See [`LICENSE.md`](LICENSE.md).
