/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: e2e/popup.spec.ts
    Description: Browser tests of the built popup: layout in every language, live rates by country, and the details view.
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
*/
import { expect, test, type Page, type Route } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { LOCALES } from "../src/shared/locales";

/** The Unicode byte order mark that CSV files for spreadsheets start with. */
const BOM = String.fromCharCode(0xfeff);

/**
 * Opens the popup.
 *
 * @param page - The page.
 * @param query - Query string for the stand-in of `chrome.*`: `?lang=pt-BR` or `?deny=1`.
 */
async function open(page: Page, query = ""): Promise<void> {
    await page.goto(`/popup.html${query}`);
    await expect(page.locator("#fields .field").first()).toBeVisible();
}

/**
 * Chooses a calculator and fills it with its example.
 *
 * @param page - The page.
 * @param id - Calculator id.
 */
async function openExample(page: Page, id: string): Promise<void> {
    await page.locator("#calculator").selectOption(id);
    await page.locator("#example").click();
}

/**
 * Chooses the currency in the settings.
 *
 * @param page - The page.
 * @param code - ISO 4217 code, or `none`.
 */
async function setCurrency(page: Page, code: string): Promise<void> {
    await page.locator("#settings-open").click();
    await page.locator("#currency").selectOption(code);
    await page.locator("#settings-back").click();
}

/**
 * Answers a central bank request with a fixed body and CORS headers, and records the request.
 *
 * @param seen - Where the URL is recorded.
 * @param body - The response text.
 * @returns A route handler.
 */
function answer(seen: string[], body: string | ((url: string) => string)) {
    return async (route: Route) => {
        const url = route.request().url();
        seen.push(url);
        await route.fulfill({
            status: 200,
            headers: { "access-control-allow-origin": "*" },
            body: typeof body === "string" ? body : body(url),
        });
    };
}

test.describe("opening the popup", () => {
    test("shows localized credits and returns focus without losing inputs", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await openExample(page, "netSalary");
        const button = page.getByRole("button", { name: "Créditos do projeto" });
        await button.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toContainText("Miguel Nischor");
        await expect(dialog).toContainText("Versão 1.2.3");
        await expect(dialog).toContainText("Apache");
        await expect(dialog.getByRole("link")).toHaveAttribute("href", "https://github.com/mgnischor/chrome-valora");
        await page.keyboard.press("Escape");
        await expect(button).toBeFocused();
        await button.click();
        await page.locator("#about-back").click();
        await expect(dialog).toBeHidden();
        await expect(page.locator("#field-salary")).toHaveValue("6000");
    });

    test("rejects a saved Brazilian selection outside Brazil even with BRL or Portuguese translations", async ({ page }) => {
        await open(page, "?lang=pt-PT&last=selicYield");
        await expect(page.locator("#calculator")).toHaveValue("roi");
        await expect(page.locator("#market")).toBeHidden();
        await setCurrency(page, "BRL");
        await expect(page.locator("#calculator option[value=selicYield]")).toHaveCount(0);
        await open(page, "?lang=en-US&last=netSalary");
        await expect(page.locator("#calculator")).toHaveValue("roi");
        await expect(page.locator("#field-salary")).toHaveCount(0);
        await open(page, "?lang=pt-BR&last=netSalary");
        await expect(page.locator("#calculator")).toHaveValue("netSalary");
    });

    test("preserves drafts and scenarios while Brazilian calculators are unavailable", async ({ page }) => {
        await open(page);
        const language = async (code: string, count: number) => {
            await page.locator("#settings-open").click();
            await page.locator("#language").selectOption(code);
            await expect(page.locator("#calculator option")).toHaveCount(count);
            await page.locator("#settings-back").click();
        };
        await language("pt_BR", 106);
        await openExample(page, "netSalary");
        await page.locator("#field-salary").fill("7234,56");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-name").fill("Salário anterior");
        await page.locator("#scenario-save").click();
        await page.locator("#details-back").click();
        await language("es", 93);
        await expect(page.locator("#calculator")).toHaveValue("roi");
        await expect(page.locator("#field-salary")).toHaveCount(0);
        await language("pt_BR", 106);
        await page.locator("#calculator").selectOption("netSalary");
        await expect(page.locator("#field-salary")).toHaveValue("7234,56");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await expect(page.locator("#scenario-table thead")).toContainText("Salário anterior");
    });

    test("shows the first calculator and calculates its example without console errors", async ({ page }) => {
        const problems: string[] = [];
        page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
        page.on("pageerror", (error) => problems.push(String(error)));
        await open(page);
        await expect(page.locator("#calculator")).toHaveValue("roi");
        await expect(page.locator("#results-empty")).toBeVisible();
        await page.locator("#example").click();
        await expect(page.locator("#headline-value")).toHaveText("25.00%");
        expect(problems).toEqual([]);
    });

    test("loads only the script of the language in use, plus the main one", async ({ page }) => {
        const scripts: string[] = [];
        page.on(
            "request",
            (request) => request.resourceType() === "script" && scripts.push(new URL(request.url()).pathname)
        );
        await open(page, "?lang=ja");
        const chunks = scripts.filter((path) => path.startsWith("/chunks/"));
        expect(chunks).toHaveLength(1);
        expect(chunks[0]).toMatch(/^\/chunks\/ja-/);
    });
});

test.describe("every language", () => {
    for (const locale of LOCALES) {
        test(`${locale.code} fits the popup in every calculator and reads ${locale.dir === "rtl" ? "right to left" : "left to right"}`, async ({
            page,
        }) => {
            test.setTimeout(60_000);
            await open(page);
            await page.locator("#settings-open").click();
            await page.locator("#language").selectOption(locale.code);
            await page.locator("#settings-back").click();
            await expect(page.locator("html")).toHaveAttribute("lang", locale.tag);
            await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
            const brazil = locale.code === "pt_BR";
            await expect(page.locator("#calculator option")).toHaveCount(brazil ? 106 : 93);
            await expect(page.locator("#calculator optgroup")).toHaveCount(brazil ? 9 : 7);
            await expect(page.locator("#calculator option[value=selicYield]")).toHaveCount(brazil ? 1 : 0);
            await expect(page.locator("#calculator option[value=netSalary]")).toHaveCount(brazil ? 1 : 0);
            await page.locator("#about-open").click();
            await expect(page.locator("#about-version")).toContainText("1.2.3");
            await page.locator("#about-back").click();

            const problems = await page.evaluate(async () => {
                const calculator = document.getElementById("calculator") as HTMLSelectElement;
                const wait = () => new Promise((resolve) => setTimeout(resolve, 0));
                const width = document.documentElement.clientWidth;
                const found: string[] = [];
                for (const id of [...calculator.options].map((option) => option.value)) {
                    calculator.value = id;
                    calculator.dispatchEvent(new Event("change", { bubbles: true }));
                    await wait();
                    (document.getElementById("example") as HTMLButtonElement).click();
                    await wait();
                    const bad: string[] = [];
                    if (document.documentElement.scrollWidth > width + 1) bad.push("page scrolls sideways");
                    for (const selector of [".inputs", ".results", ".toolbar", ".description", ".header"]) {
                        const element = document.querySelector(selector);
                        if (element && element.scrollWidth > element.clientWidth + 1) bad.push(`${selector} overflows`);
                    }
                    for (const element of document.querySelectorAll("#main-view *")) {
                        if (element.closest("select")) continue;
                        const box = element.getBoundingClientRect();
                        if (box.width > 0 && (box.right > width + 1 || box.left < -1)) {
                            bad.push(`${element.tagName.toLowerCase()} is outside the popup`);
                            break;
                        }
                    }
                    if (bad.length > 0) found.push(`${id}: ${bad.join(", ")}`);
                }
                return found;
            });
            expect(problems).toEqual([]);
        });
    }

    test("changes every text at once and keeps what was typed, rewritten in the new number format", async ({
        page,
    }) => {
        await open(page);
        await page.locator("#calculator").selectOption("loan");
        await page.locator("#field-principal").fill("1234.5");
        await page.locator("#settings-open").click();
        await page.locator("#language").selectOption("pt_BR");
        await page.locator("#settings-back").click();
        await expect(page.locator("#field-principal")).toHaveValue("1234,5");
        await expect(page.locator("#copy")).toHaveText("Copiar resultados");
        await page.locator("#settings-open").click();
        await page.locator("#language").selectOption("de");
        await page.locator("#settings-back").click();
        await expect(page.locator("#field-principal")).toHaveValue("1234,5");
        await expect(page.locator("#copy")).toHaveText("Ergebnisse kopieren");
    });
});

test.describe("calculators", () => {
    test("calculates CLT examples in reais with an unrelated display currency", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await setCurrency(page, "EUR");
        for (const [id, expected] of [
            ["netSalary", "R$ 4.875,53"], ["inss", "R$ 641,50"], ["irrf", "R$ 332,97"],
            ["thirteenth", "R$ 4.500,00"], ["vacation", "R$ 5.333,33"], ["overtime", "R$ 225,00"],
        ]) {
            await openExample(page, id);
            await expect(page.locator("#headline-value")).toHaveText(expected);
        }
    });

    test("shows examples from all five groups of additional metrics", async ({ page }) => {
        await open(page);
        for (const [id, expected] of [
            ["dueFV", "$231.00"],
            ["enterpriseValue", "$3,800.00"],
            ["netDebt", "$800.00"],
            ["taxShield", "$20.00"],
            ["targetPrice", "$88.00"],
        ]) {
            await openExample(page, id);
            await expect(page.locator("#headline-value")).toHaveText(expected);
        }
    });

    test("the new calculators work out their examples", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await openExample(page, "priceFormation");
        await expect(page.locator("#headline-value")).toHaveText("R$ 120,00");
        await openExample(page, "simplesNacional");
        await expect(page.locator("#result-list")).toContainText("8,20%");
        await openExample(page, "employerCost");
        await expect(page.locator("#headline-value")).toHaveText("R$ 8.344,44");
        await openExample(page, "policyYield");
        await expect(page.locator("#headline-value")).toContainText("11.481,05");
    });

    test("the Brazilian calculators stay in reais whatever currency is chosen", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await setCurrency(page, "EUR");
        await openExample(page, "employerCost");
        await expect(page.locator("#headline-value")).toHaveText("R$ 8.344,44");
        await openExample(page, "policyYield");
        await expect(page.locator("#headline-value")).toContainText("€");
    });
});

test.describe("statistics", () => {
    test("summarizes decimal commas and exports sorted frequencies", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await expect(page.locator('#calculator optgroup[label="Estatística"] option')).toHaveCount(15);
        await page.locator("#calculator").selectOption("summaryStats");
        await page.locator("#field-x").fill("3,5; 1,5; 1,5; 3,5");
        await expect(page.locator("#headline-value")).toHaveText("2,5");
        await page.locator("#details-open").click();
        await expect(page.locator("#tab-sensitivity")).toBeHidden();
        await expect(page.locator("#tab-schedule")).toHaveText("Tabela");
        await expect(page.locator("#schedule-table tbody tr")).toHaveCount(2);
        const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#schedule-csv").click()]);
        const csv = await readFile((await download.path())!, "utf8");
        expect(csv).toContain("1,5;2;0,5;0,5");
        expect(csv).toContain("3,5;2;0,5;1");
    });

    test("validates paired series and shows regression residuals", async ({ page }) => {
        await open(page);
        await openExample(page, "regression");
        await expect(page.locator("#headline-value")).toHaveText("5.8");
        await page.locator("#field-y").fill("10; 20");
        await expect(page.locator("#field-y")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#error-y")).toContainText("same length");
        await page.locator("#field-x").fill("1; 2");
        await expect(page.locator("#headline-value")).toHaveText("60");
        await page.locator("#details-open").click();
        await expect(page.locator("#schedule-table thead")).toContainText("Residual");
        await expect(page.locator("#schedule-table tbody tr")).toHaveCount(2);
    });

    test("rejects impossible event counts and preserves small probabilities", async ({ page }) => {
        await open(page);
        await openExample(page, "binomial");
        await page.locator("#field-k").fill("21");
        await expect(page.locator("#field-k")).toHaveAttribute("aria-invalid", "true");
        await page.locator("#field-k").fill("20");
        await expect(page.locator("#headline-value")).toHaveText("3.486784E-11");
    });
});

test.describe("live rates by country", () => {
    test("fetch the policy rate and the dollar of the central bank of the chosen currency, and nobody else's", async ({
        page,
    }) => {
        const external: string[] = [];
        await page.route(
            (url) => url.hostname !== "127.0.0.1",
            (route) => {
                external.push(route.request().url());
                return route.abort();
            }
        );
        const ecb: string[] = [];
        // Routes added later run first, so this answer wins over the catch-all above for its own host.
        await page.route(
            "https://data-api.ecb.europa.eu/**",
            answer(ecb, (url) =>
                url.includes("/FM/")
                    ? "TIME_PERIOD,OBS_VALUE\n2026-09-16,2.5\n"
                    : "TIME_PERIOD,OBS_VALUE\n2026-11-18,1.0968\n"
            )
        );
        await open(page);
        await setCurrency(page, "EUR");
        await openExample(page, "currencyVsPolicy");
        await page.locator("#reset").click();
        await expect(page.locator("#market-text")).toContainText("ECB");
        await expect(page.locator("#market-action")).toHaveText("Fetch rates");

        await page.locator("#market-action").click();
        await expect(page.locator("#market-text")).toContainText("Policy rate 2.50%");
        await expect(page.locator("#field-policyRate")).toHaveValue("2.5");
        await expect(page.locator("#field-spot")).toHaveValue("0.9117433");
        expect(ecb).toHaveLength(2);
        expect(
            await page.evaluate(() => (window as unknown as { __chrome: { requested: string[] } }).__chrome.requested)
        ).toEqual(["https://data-api.ecb.europa.eu/*"]);
        expect(external).toEqual([]);
    });

    test("ask the Central Bank of Brazil for the Brazilian calculators, whatever the currency", async ({ page }) => {
        const seen: string[] = [];
        await page.route("https://api.bcb.gov.br/**", async (route) => {
            const url = route.request().url();
            const body = url.includes("sgs.432")
                ? '[{"data":"16/11/2026","valor":"13.75"}]'
                : url.includes("sgs.1/")
                  ? '[{"data":"17/11/2026","valor":"5.7851"}]'
                  : url.includes("sgs.4389")
                    ? '[{"data":"17/11/2026","valor":"13.65"}]'
                    : '[{"data":"01/10/2026","valor":"4.63"}]';
            await answer(seen, body)(route);
        });
        await open(page, "?lang=pt-BR");
        await setCurrency(page, "EUR");
        await openExample(page, "realReturn");
        await page.locator("#reset").click();
        await expect(page.locator("#market-text")).toContainText("BCB");
        await page.locator("#market-action").click();
        await expect(page.locator("#market-text")).toContainText("CDI 13,65%");
        await expect(page.locator("#market-text")).toContainText("IPCA 4,63%");
        await expect(page.locator("#field-cdi")).toHaveValue("13,65");
        await expect(page.locator("#field-ipca")).toHaveValue("4,63");
        expect(new Set(seen.map((url) => new URL(url).hostname))).toEqual(new Set(["api.bcb.gov.br"]));
    });

    test("use two hosts when the policy rate and the quote come from different institutions", async ({ page }) => {
        const hosts = new Set<string>();
        await page.route("https://stats.bis.org/**", async (route) => {
            hosts.add("stats.bis.org");
            await answer([], "FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nD,RU,2026-11-10,14\n")(route);
        });
        await page.route("https://www.cbr.ru/**", async (route) => {
            hosts.add("www.cbr.ru");
            await answer(
                [],
                '<ValCurs Date="19.11.2026"><Valute><CharCode>USD</CharCode><VunitRate>82,2281</VunitRate></Valute></ValCurs>'
            )(route);
        });
        await open(page);
        await setCurrency(page, "RUB");
        await openExample(page, "currencyVsPolicy");
        await page.locator("#reset").click();
        await page.locator("#market-action").click();
        await expect(page.locator("#field-policyRate")).toHaveValue("14");
        await expect(page.locator("#field-spot")).toHaveValue("82.2281");
        expect(hosts).toEqual(new Set(["stats.bis.org", "www.cbr.ru"]));
        expect(
            await page.evaluate(() => (window as unknown as { __chrome: { requested: string[] } }).__chrome.requested)
        ).toEqual(["https://stats.bis.org/*", "https://www.cbr.ru/*"]);
    });

    test("say so when a currency has no central bank feed, and do not offer to fetch", async ({ page }) => {
        await open(page);
        await setCurrency(page, "BDT");
        await openExample(page, "policyYield");
        await expect(page.locator("#market")).toBeVisible();
        await expect(page.locator("#market-text")).toContainText("No central bank feed");
        await expect(page.locator("#market-action")).toBeHidden();
    });

    test("respect a refused permission: nothing is requested from the network and the setting stays off", async ({
        page,
    }) => {
        const external: string[] = [];
        await page.route(
            (url) => url.hostname !== "127.0.0.1",
            (route) => {
                external.push(route.request().url());
                return route.abort();
            }
        );
        await open(page, "?deny=1");
        await setCurrency(page, "EUR");
        await openExample(page, "currencyVsPolicy");
        await page.locator("#market-action").click();
        await expect(page.locator("#status")).toContainText("Permission denied");
        await page.locator("#settings-open").click();
        await expect(page.locator("#live-rates")).not.toBeChecked();
        expect(external).toEqual([]);
    });

    test("fall back to typing when the central bank cannot be reached, and let the user retry", async ({ page }) => {
        await page.route("https://data-api.ecb.europa.eu/**", (route) => route.abort());
        await open(page);
        await setCurrency(page, "EUR");
        await openExample(page, "currencyVsPolicy");
        await page.locator("#market-action").click();
        await expect(page.locator("#market-text")).toContainText("Could not reach the central bank");
        await expect(page.locator("#market-action")).toHaveText("Retry");
        await expect(page.locator("#field-policyRate")).toHaveValue("5");
    });

    test("turning live rates off removes every permission", async ({ page }) => {
        await page.route("https://data-api.ecb.europa.eu/**", answer([], "TIME_PERIOD,OBS_VALUE\n2026-09-16,2.5\n"));
        await open(page);
        await setCurrency(page, "EUR");
        await openExample(page, "policyYield");
        await page.locator("#market-action").click();
        await expect(page.locator("#market-text")).toContainText("Policy rate");
        await page.locator("#settings-open").click();
        await expect(page.locator("#live-rates")).toBeChecked();
        await page.locator("#live-rates").uncheck();
        await expect
            .poll(() =>
                page.evaluate(() => (window as unknown as { __chrome: { removed: string[] } }).__chrome.removed)
            )
            .toEqual(["https://data-api.ecb.europa.eu/*"]);
    });

    test("turning live rates on in Settings fetches the market of the calculator on screen", async ({ page }) => {
        const seen: string[] = [];
        const ecb: string[] = [];
        await page.route("https://api.bcb.gov.br/**", async (route) => {
            const url = route.request().url();
            const body = url.includes("sgs.432")
                ? '[{"data":"16/11/2026","valor":"13.75"}]'
                : url.includes("sgs.1/")
                  ? '[{"data":"17/11/2026","valor":"5.7851"}]'
                  : url.includes("sgs.4389")
                    ? '[{"data":"17/11/2026","valor":"13.65"}]'
                    : '[{"data":"01/10/2026","valor":"4.63"}]';
            await answer(seen, body)(route);
        });
        await page.route("https://data-api.ecb.europa.eu/**", async (route) => {
            ecb.push(route.request().url());
            await route.abort();
        });
        await open(page, "?lang=pt-BR");
        await setCurrency(page, "EUR");
        await openExample(page, "selicYield");
        await page.locator("#settings-open").click();
        await page.locator("#live-rates").check();

        await expect.poll(() => seen.length).toBeGreaterThan(0);
        expect(new Set(seen.map((url) => new URL(url).hostname))).toEqual(new Set(["api.bcb.gov.br"]));
        expect(ecb).toEqual([]);
        await expect(page.locator("#live-rates")).toBeChecked();
    });

    test("turns the setting off when the market permission was revoked outside the popup", async ({ page }) => {
        await page.route(
            "https://data-api.ecb.europa.eu/**",
            answer([], (url) =>
                url.includes("/FM/")
                    ? "TIME_PERIOD,OBS_VALUE\n2026-09-16,2.5\n"
                    : "TIME_PERIOD,OBS_VALUE\n2026-11-18,1.0968\n"
            )
        );
        await open(page);
        await setCurrency(page, "EUR");
        await openExample(page, "policyYield");
        await page.locator("#market-action").click();
        await expect(page.locator("#market-text")).toContainText("Policy rate 2.50%");
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        (window as unknown as { __chrome: { stored: { sync: { settings?: { liveRates?: boolean } } } } })
                            .__chrome.stored.sync.settings?.liveRates
                )
            )
            .toBe(true);

        // A reload starts the browser stub without the granted permission, like a permission revoked in
        // chrome://extensions while the popup was closed.
        await page.reload();
        await expect(page.locator("#fields .field").first()).toBeVisible();
        await page.locator("#settings-open").click();
        await expect(page.locator("#live-rates")).not.toBeChecked();
        expect(
            await page.evaluate(
                () =>
                    (window as unknown as { __chrome: { stored: { local: Record<string, unknown> } } }).__chrome.stored
                        .local.marketRates
            )
        ).toBeUndefined();
    });

    test("turning live rates off while a download is in flight stores and applies nothing", async ({ page }) => {
        let release!: () => void;
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        let requested = 0;
        let served = 0;
        await page.route("https://api.bcb.gov.br/**", async (route) => {
            requested += 1;
            await gate;
            const url = route.request().url();
            const body = url.includes("sgs.432")
                ? '[{"data":"16/11/2026","valor":"13.75"}]'
                : url.includes("sgs.1/")
                  ? '[{"data":"17/11/2026","valor":"5.7851"}]'
                  : url.includes("sgs.4389")
                    ? '[{"data":"17/11/2026","valor":"13.65"}]'
                    : '[{"data":"01/10/2026","valor":"4.63"}]';
            await answer([], body)(route).catch(() => undefined);
            served += 1;
        });
        await open(page, "?lang=pt-BR");
        await openExample(page, "selicYield");
        await page.locator("#reset").click();
        await page.locator("#settings-open").click();
        await page.locator("#live-rates").check();
        await expect.poll(() => requested).toBeGreaterThan(0);
        await page.locator("#live-rates").uncheck();
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        (window as unknown as { __chrome: { stored: { local: Record<string, unknown> } } }).__chrome
                            .stored.local.marketRates
                )
            )
            .toBeUndefined();

        release();
        await expect.poll(() => served).toBe(requested);
        // Give a late answer every chance to write before checking that it did not.
        await page.waitForTimeout(250);
        expect(
            await page.evaluate(
                () =>
                    (window as unknown as { __chrome: { stored: { local: Record<string, unknown> } } }).__chrome
                        .stored.local.marketRates
            )
        ).toBeUndefined();
        await page.locator("#settings-back").click();
        await expect(page.locator("#field-selic")).toHaveValue("");
    });
});

test.describe("details view", () => {
    test("lists the schedule of a loan, row by row, with a chart", async ({ page }) => {
        await open(page);
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        await expect(page.locator("#details-title")).toHaveText("Loan payment");
        await expect(page.locator("#tab-schedule")).toHaveAttribute("aria-selected", "true");
        await expect(page.locator("#schedule-table tbody tr")).toHaveCount(360);
        await expect(page.locator("#schedule-table tbody tr").first()).toContainText("$1,264.14");
        await expect(page.locator("#schedule-table tbody tr").last()).toContainText("$0.00");
        await expect(page.locator("#schedule-chart polyline")).toHaveCount(1);
        await page.locator("#details-back").click();
        await expect(page.locator("#main-view")).toBeVisible();
    });

    test("has no schedule tab for a calculator without one, and opens on the what-if analysis", async ({ page }) => {
        await open(page);
        await openExample(page, "roi");
        await page.locator("#details-open").click();
        await expect(page.locator("#tab-schedule")).toBeHidden();
        await page.locator("#tab-sensitivity").click();
        await expect(page.locator("#sens-table tbody tr")).toHaveCount(5);
        await expect(page.locator("#sens-table tbody tr.base")).toContainText("0%");
    });

    test("recalculates a result when one input moves 10 and 20 percent", async ({ page }) => {
        await open(page);
        await openExample(page, "roi");
        await page.locator("#details-open").click();
        await page.locator("#tab-sensitivity").click();
        await page.locator("#sens-field").selectOption("returned");
        const rows = page.locator("#sens-table tbody tr");
        await expect(rows.nth(0)).toContainText("$10,000.00");
        await expect(rows.nth(0)).toContainText("0.00%");
        await expect(rows.nth(2)).toContainText("25.00%");
        await expect(rows.nth(4)).toContainText("50.00%");
        await page.locator("#sens-output").selectOption("netProfit");
        await expect(rows.nth(4)).toContainText("$5,000.00");
    });

    test("saves scenarios, compares them with the current inputs, loads one back and deletes one", async ({ page }) => {
        await open(page);
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-name").fill("Base");
        await page.locator("#scenario-save").click();
        await page.locator("#details-back").click();
        await page.locator("#field-principal").fill("300000");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-save").click();

        const header = page.locator("#scenario-table thead th");
        await expect(header).toHaveCount(4);
        await expect(header.nth(2)).toContainText("Base");
        await expect(header.nth(3)).toContainText("Scenario 2");
        const payment = page.locator("#scenario-table tbody tr.result-row").first();
        await expect(payment).toContainText("$1,896.20");
        await expect(payment).toContainText("$1,264.14");

        await header.nth(2).getByRole("button", { name: "Load" }).click();
        await expect(page.locator("#main-view")).toBeVisible();
        await expect(page.locator("#field-principal")).toHaveValue("200000");
        await expect(page.locator("#headline-value")).toHaveText("$1,264.14");

        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-table thead th").nth(2).getByRole("button", { name: "Delete" }).click();
        await expect(page.locator("#scenario-table thead th")).toHaveCount(3);
    });

    test("keeps saved scenarios of one calculator out of another", async ({ page }) => {
        await open(page);
        await openExample(page, "roi");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-save").click();
        await page.locator("#details-back").click();
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await expect(page.locator("#scenario-empty")).toBeVisible();
        await expect(page.locator("#scenario-table thead th")).toHaveCount(2);
    });

    test("exports the schedule as a CSV file for a spreadsheet", async ({ page }) => {
        await open(page);
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#schedule-csv").click()]);
        expect(download.suggestedFilename()).toBe("loan-schedule.csv");
        const text = await readFile((await download.path())!, "utf8");
        expect(text.startsWith(`${BOM}Period,Payment,Interest,Principal,Balance\r\n`)).toBe(true);
        const lines = text.trim().split("\r\n");
        expect(lines).toHaveLength(361);
        expect(lines[1]!.startsWith("1,1264.136")).toBe(true);
        expect(lines[360]!.endsWith(",0")).toBe(true);
    });

    test("writes a CSV with semicolons and decimal commas for a language that uses them", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#schedule-csv").click()]);
        const text = await readFile((await download.path())!, "utf8");
        const [header, first] = text.split("\r\n");
        expect(header!.split(";")).toHaveLength(5);
        expect(first!.split(";")).toHaveLength(5);
        expect(first).toMatch(/^1;1264,136\d*;/);
    });

    test("exports the scenarios, the current inputs and the results, without spreadsheet formulas", async ({
        page,
    }) => {
        await open(page);
        await openExample(page, "loan");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-name").fill("=HYPERLINK(1)");
        await page.locator("#scenario-save").click();
        const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#scenario-csv").click()]);
        const text = await readFile((await download.path())!, "utf8");
        expect(text).toContain(",Current,'=HYPERLINK(1)\r\n");
        expect(text).toContain("Monthly payment,1264.136");
        expect(text).toContain("Annual interest rate,6.5,6.5");
    });

    test("shows and exports the names of choices and categories in scenarios", async ({ page }) => {
        await open(page);
        await openExample(page, "depreciation");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-save").click();
        const method = page
            .locator("#scenario-table tbody tr")
            .filter({ has: page.locator("th", { hasText: "Method" }) });
        await expect(method).toContainText("Straight line");
        const [choices] = await Promise.all([
            page.waitForEvent("download"),
            page.locator("#scenario-csv").click(),
        ]);
        expect(await readFile((await choices.path())!, "utf8")).toContain("Method,Straight line,Straight line");

        await page.locator("#details-back").click();
        await openExample(page, "fleuriet");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-save").click();
        const [categories] = await Promise.all([
            page.waitForEvent("download"),
            page.locator("#scenario-csv").click(),
        ]);
        expect(await readFile((await categories.path())!, "utf8")).toContain(
            "Financial structure,Type II – Solid,Type II – Solid"
        );
    });

    test("writes series inputs with the decimal mark of the language in the scenario CSV", async ({ page }) => {
        await open(page, "?lang=pt-BR");
        await openExample(page, "investment");
        await page.locator("#field-cashFlows").fill("400,5\n400,5\n400,5\n300");
        await page.locator("#details-open").click();
        await page.locator("#tab-scenarios").click();
        await page.locator("#scenario-save").click();
        const [download] = await Promise.all([
            page.waitForEvent("download"),
            page.locator("#scenario-csv").click(),
        ]);
        expect(await readFile((await download.path())!, "utf8")).toContain('"400,5; 400,5; 400,5; 300"');
    });
});
