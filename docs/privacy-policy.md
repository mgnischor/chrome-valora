<!--
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: docs/privacy-policy.md
    Description: Privacy policy for local storage and optional market data requests.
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

# Valora Privacy Policy

**Effective date:** November 18, 2026

Valora is a Chrome extension with business calculators (ROI, liquidity ratios, break-even, NPV, IRR,
loan payments, policy-rate and dollar investments, Brazilian payroll and tax, and more). This policy
explains what the extension does with your information.

## Summary

- Valora **does not collect, transmit, sell or share any personal data**.
- Everything happens locally in your browser. The extension has no server, no account system, no
  analytics and no tracking. **By default it makes no network requests.**
- The project credits open locally. Only following the repository link opens GitHub in a separate
  tab. The link contains no calculator inputs or results.
- If you turn on the optional **live rates**, it downloads public figures (a policy rate and the US
  dollar quote) from the central bank of the currency you chose. Those requests carry no information
  about you. See [Optional network requests](#optional-network-requests).
- The figures you type are used to compute the results and are discarded when you close the popup,
  unless you leave the optional memory on, which keeps them in browser memory only, or you save a
  scenario, which keeps it on your device until you delete it.

## What Valora does

Valora shows a list of calculators. You type figures such as an amount invested, a discount rate or a
list of cash flows, and Valora computes the results on your device. It can also spell a result out
period by period, show how it changes when one input changes, and keep named scenarios side by side. You
can copy the inputs and results as text with the **Copy results** button, and export a table or a
comparison as a CSV file. The calculators that use a policy rate or a dollar quote can fill in the
current figure for you if you allow it.

## Information we collect

None. The developer never receives any information from the extension: no figures you type, no results,
no scenarios, no browsing activity, no page content, no clipboard content, no device or usage data.

## Information stored on your device

| Information                                                                                                                                    | Where it is stored                                                   | Purpose                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Your preferences (language, currency, decimal places, whether to remember what you typed, whether live rates are on, the last calculator used) | `chrome.storage.sync`                                                | Remember your settings between sessions. Contains no business data.   |
| The text you typed into each calculator, **only if "Remember what I typed" is on** (it is on by default)                                       | `chrome.storage.session`: browser memory only, never written to disk | Show your figures again when you reopen the popup.                    |
| Scenarios you save (a name and the inputs of a calculator), **only when you press "Save current inputs"**                                      | `chrome.storage.local`: your browser profile, on disk                | Compare the same calculator with different inputs.                    |
| The last downloaded rates of each market, **only if you turn on live rates**                                                                   | `chrome.storage.local`: your browser profile, on disk                | Fill in the calculators, and work offline. Public data, not personal. |

Details:

- **Preferences and Chrome Sync.** `chrome.storage.sync` is a feature of Chrome. If you are signed in to
  Chrome with sync enabled, Chrome may sync these preferences across your devices through your Google
  account. That is handled by Google under its own privacy policy; the developer has no access to it.
- **What you typed.** It is kept unencrypted in browser memory and is erased when Chrome closes.
  Turning off **Remember what I typed while the browser is open** in the settings deletes it
  immediately, and **Reset** clears the fields of the calculator you are using.
- **Saved scenarios.** They are stored unencrypted on your device and are not synced. Each calculator
  keeps up to six; saving another replaces the oldest. **Delete** removes one at any time, and removing
  the extension removes them all. Business figures you save stay on your device.
- **Figures you do not save.** With the memory off, what you type exists only while the popup is open.
- **Downloaded rates.** They are public market data and are not linked to you. Turning live rates off
  deletes them.
- **CSV files.** Export creates the file in your browser from data already on your device, and your
  browser saves it where you choose. Nothing is uploaded.

## Optional network requests

Live rates are **off by default**. When you turn them on (in the settings, or with the **Fetch rates**
button of a calculator that uses a rate), Chrome asks you to allow Valora to contact the feeds of one
market, and Valora then makes anonymous `GET` requests for public figures: a policy rate, a dollar
quote and, for Brazil, the CDI and the IPCA.

Which hosts are contacted depends on the market, which follows the currency you chose in the settings
(the Brazilian calculators always use Brazil):

| Market         | Hosts contacted                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Brazil         | `api.bcb.gov.br` (Central Bank of Brazil)                                                                                         |
| Euro area      | `data-api.ecb.europa.eu` (European Central Bank)                                                                                  |
| United States  | `markets.newyorkfed.org` (Federal Reserve Bank of New York)                                                                       |
| United Kingdom | `www.bankofengland.co.uk` (Bank of England)                                                                                       |
| Canada         | `www.bankofcanada.ca` (Bank of Canada)                                                                                            |
| Poland         | `api.nbp.pl` and `static.nbp.pl` (National Bank of Poland)                                                                        |
| Russia         | `stats.bis.org` (policy rate) and `www.cbr.ru` (Bank of Russia, dollar quote)                                                     |
| Ukraine        | `bank.gov.ua` (National Bank of Ukraine, dollar quote)                                                                            |
| Turkey         | `stats.bis.org` (policy rate) and `www.tcmb.gov.tr` (Central Bank of Turkey, dollar)                                              |
| Other markets  | `stats.bis.org` (policy rates, Bank for International Settlements) and `api.frankfurter.dev` (ECB reference rates, dollar quotes) |

Currencies of the other markets are listed in the settings; a currency without a public feed simply has
none, and you type the rates yourself.

- The requests contain no cookies, no credentials, no figures you typed and no information about you.
  Like any web request, they reveal your IP address to the servers of the institution, which are
  operated by that institution under its own policies, not by the developer.
- Only the market you use is contacted, and each permission is requested separately.
- The extension's content security policy allows connections to these hosts and no other.
- The downloaded figures are validated, kept for offline use, and used only to fill in fields.
- Turning live rates off removes every permission and deletes the downloaded figures. You can also
  revoke the permissions at any time in `chrome://extensions`.

## Clipboard

When you press **Copy results**, Valora writes the inputs and results to your clipboard. This uses your
click and needs no special permission. Valora never reads the clipboard.

## Web page content

Valora does not read, collect or transmit the content of the pages you visit. It declares no content
scripts and requests no permission to access websites other than the optional central bank feeds above.

## Permissions

| Permission                                          | Why Valora needs it                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `storage`                                           | Save your preferences and scenarios, and hold what you typed in memory while the browser is open. |
| Optional hosts: the central bank feeds listed above | Download policy rates and dollar quotes, only if you turn on live rates, one market at a time.    |

Valora requests no other permissions and declares no content scripts.

## Third parties

Valora does not use third-party services, SDKs, advertising or analytics, and it does not sell or share
data with anyone. The only external services it can contact are the public data feeds of central banks
and of the Bank for International Settlements and Frankfurter (which republish central bank data),
listed above, only if you turn on live rates. Its use of information complies with the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq),
including the Limited Use requirements.

## Not financial advice

Valora's results are mathematical estimates based on the figures you enter and on standard textbook
formulas. They do not account for taxes (except the Brazilian income tax of fixed income and the Simples
Nacional tables, which are those in force when the extension was written and may have changed), fees,
inflation, risk or your particular situation, and they are not financial, tax, legal or investment
advice. Rates downloaded from central banks may be delayed or revised. Check important decisions with a
qualified professional.

## Security

Because the extension never sends your data off your device, there is nothing for the developer to store
or leak. You remain responsible for keeping your device and browser profile secure.

## Children's privacy

Valora is a general-purpose utility and is not directed at children. It does not knowingly collect
information from anyone.

## Changes to this policy

If the extension's data practices change (for example, if a future version connects to another
service), this policy will be updated before that version is released, and the effective date above
will change.

## Contact

Questions about this policy: Miguel Nischor, [miguel@nischor.com.br](mailto:miguel@nischor.com.br).
