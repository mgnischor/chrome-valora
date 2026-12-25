/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/market.test.ts
    Description: Unit tests for the optional download of policy rates and dollar quotes.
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
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    MARKET_TTL_MS,
    MarketError,
    clearRates,
    fetchMarketRates,
    hasMarketPermission,
    isFresh,
    loadRates,
    marketPermissions,
    revokeMarketPermissions,
    sanitizeRates,
    saveRates,
    sourceMarket,
    sourceReading,
    type MarketRates,
} from "../src/shared/market";
import { marketById } from "../src/shared/markets";
import { fxUrl, policyUrl, sgsLatestUrl, sgsUrl } from "../src/shared/sources";

const NOW = new Date(2026, 10, 18, 12, 0, 0).getTime();

const BRAZIL = marketById("BR")!;
const EURO = marketById("EU")!;
const UKRAINE = marketById("UA")!;
const RUSSIA = marketById("RU")!;
const UNITED_STATES = marketById("US")!;

const RATES: MarketRates = {
    market: "BR",
    policy: { date: "2026-11-16", value: 0.1375 },
    usd: { date: "2026-11-17", value: 5.7851 },
    cdi: { date: "2026-11-17", value: 0.1365 },
    ipca: { date: "2026-10-01", value: 0.0463 },
    fetchedAt: NOW,
};

/**
 * Builds a fake `fetch` that answers each URL with the given text.
 *
 * @param responses - Text by URL; an `Error` makes the request fail and a number sets the HTTP status.
 * @returns The fake and its mock.
 */
function fakeFetch(responses: Record<string, string | number | Error>) {
    const mock = vi.fn(async (url: string) => {
        const body = responses[url];
        if (body instanceof Error) throw body;
        if (body === undefined || typeof body === "number") {
            return { ok: false, status: body ?? 404, text: async () => "" };
        }
        return { ok: true, status: 200, text: async () => body };
    });
    return { fetcher: mock as unknown as typeof fetch, mock };
}

const BRAZIL_ANSWERS: Record<string, string> = {
    [policyUrl(BRAZIL.policy!, NOW)]: '[{"data":"16/11/2026","valor":"13.75"},{"data":"09/12/2026","valor":"14.25"}]',
    [fxUrl(BRAZIL.fx!, NOW)]: '[{"data":"17/11/2026","valor":"5.7851"}]',
    [sgsUrl(4389, NOW)]: '[{"data":"17/11/2026","valor":"13.65"}]',
    [sgsLatestUrl(13522)]: '[{"data":"01/10/2026","valor":"4.63"}]',
};

describe("fetchMarketRates", () => {
    it("downloads the policy rate, the dollar, the CDI and the IPCA of Brazil, and turns percentages into fractions", async () => {
        const { fetcher, mock } = fakeFetch(BRAZIL_ANSWERS);
        expect(await fetchMarketRates(BRAZIL, fetcher, NOW)).toEqual({
            market: "BR",
            policy: { date: "2026-11-16", value: 0.1375 },
            usd: { date: "2026-11-17", value: 5.7851 },
            cdi: { date: "2026-11-17", value: 0.1365 },
            ipca: { date: "2026-10-01", value: 0.0463 },
            fetchedAt: NOW,
        });
        expect(mock).toHaveBeenCalledTimes(4);
    });

    it("sends plain requests without credentials or cache", async () => {
        const { fetcher, mock } = fakeFetch(BRAZIL_ANSWERS);
        await fetchMarketRates(BRAZIL, fetcher, NOW);
        for (const [, init] of mock.mock.calls as unknown as [string, RequestInit][]) {
            expect(init.credentials).toBe("omit");
            expect(init.cache).toBe("no-store");
            expect(init.signal).toBeInstanceOf(AbortSignal);
            expect(init.headers).toBeUndefined();
        }
    });

    it("downloads only the feeds of the market: Europe has no CDI or IPCA", async () => {
        const { fetcher, mock } = fakeFetch({
            [policyUrl(EURO.policy!, NOW)]: "TIME_PERIOD,OBS_VALUE\n2026-09-16,2.5\n",
            [fxUrl(EURO.fx!, NOW)]: "TIME_PERIOD,OBS_VALUE\n2026-11-18,1.0968\n",
        });
        const rates = await fetchMarketRates(EURO, fetcher, NOW);
        expect(rates.policy).toEqual({ date: "2026-09-16", value: 0.025 });
        expect(rates.usd!.value).toBeCloseTo(1 / 1.0968, 10);
        expect(rates.cdi).toBeNull();
        expect(rates.ipca).toBeNull();
        expect(mock.mock.calls.map(([url]) => new URL(url as string).hostname)).toEqual([
            "data-api.ecb.europa.eu",
            "data-api.ecb.europa.eu",
        ]);
    });

    it("works for a market that has no policy feed, leaving the rate for the user to type", async () => {
        const { fetcher, mock } = fakeFetch({
            [fxUrl(UKRAINE.fx!, NOW)]: '[{"rate":45.202,"exchangedate":"19.11.2026"}]',
        });
        const rates = await fetchMarketRates(UKRAINE, fetcher, NOW);
        expect(rates.policy).toBeNull();
        expect(rates.usd).toEqual({ date: "2026-11-19", value: 45.202 });
        expect(mock).toHaveBeenCalledTimes(1);
    });

    it("works for the United States, whose quote is the dollar itself", async () => {
        const { fetcher } = fakeFetch({
            [policyUrl(UNITED_STATES.policy!, NOW)]: '{"refRates":[{"effectiveDate":"2026-11-17","percentRate":3.88}]}',
        });
        const rates = await fetchMarketRates(UNITED_STATES, fetcher, NOW);
        expect(rates.policy).toEqual({ date: "2026-11-17", value: 0.0388 });
        expect(rates.usd).toBeNull();
    });

    it("contacts the host of the BIS for the policy rate and the central bank for the quote", async () => {
        const { fetcher, mock } = fakeFetch({
            [policyUrl(RUSSIA.policy!, NOW)]: "TIME_PERIOD,OBS_VALUE\n2026-11-10,14\n",
            [fxUrl(RUSSIA.fx!, NOW)]:
                '<ValCurs Date="19.11.2026"><Valute><CharCode>USD</CharCode><VunitRate>82,2281</VunitRate></Valute></ValCurs>',
        });
        const rates = await fetchMarketRates(RUSSIA, fetcher, NOW);
        expect(rates.policy!.value).toBeCloseTo(0.14, 10);
        expect(rates.usd!.value).toBe(82.2281);
        expect(new Set(mock.mock.calls.map(([url]) => new URL(url as string).hostname))).toEqual(
            new Set(["stats.bis.org", "www.cbr.ru"])
        );
    });

    it("keeps what it got when one feed fails", async () => {
        const { fetcher } = fakeFetch({
            ...BRAZIL_ANSWERS,
            [fxUrl(BRAZIL.fx!, NOW)]: 503,
            [sgsLatestUrl(13522)]: new Error("offline"),
        });
        const rates = await fetchMarketRates(BRAZIL, fetcher, NOW);
        expect(rates.policy?.value).toBe(0.1375);
        expect(rates.cdi?.value).toBe(0.1365);
        expect(rates.usd).toBeNull();
        expect(rates.ipca).toBeNull();
    });

    it("reports a network failure when nothing could be downloaded", async () => {
        const { fetcher } = fakeFetch(
            Object.fromEntries(Object.keys(BRAZIL_ANSWERS).map((url) => [url, new Error("offline")]))
        );
        await expect(fetchMarketRates(BRAZIL, fetcher, NOW)).rejects.toMatchObject({
            name: "MarketError",
            code: "NETWORK",
        });
    });

    it("reports a bad response when every feed answers with something unusable", async () => {
        const { fetcher } = fakeFetch(Object.fromEntries(Object.keys(BRAZIL_ANSWERS).map((url) => [url, 503])));
        await expect(fetchMarketRates(BRAZIL, fetcher, NOW)).rejects.toMatchObject({ code: "BAD_RESPONSE" });
        const empty = fakeFetch(Object.fromEntries(Object.keys(BRAZIL_ANSWERS).map((url) => [url, "[]"])));
        await expect(fetchMarketRates(BRAZIL, empty.fetcher, NOW)).rejects.toBeInstanceOf(MarketError);
    });

    it("rejects implausible values instead of showing them", async () => {
        const { fetcher } = fakeFetch({
            [policyUrl(BRAZIL.policy!, NOW)]: '[{"data":"16/11/2026","valor":"1375"}]',
            [fxUrl(BRAZIL.fx!, NOW)]: '[{"data":"17/11/2026","valor":"-5"}]',
            [sgsUrl(4389, NOW)]: '[{"data":"17/11/2026","valor":"99999"}]',
            [sgsLatestUrl(13522)]: "[]",
        });
        await expect(fetchMarketRates(BRAZIL, fetcher, NOW)).rejects.toMatchObject({ code: "BAD_RESPONSE" });
    });
});

describe("sanitizeRates", () => {
    it("accepts valid rates and drops anything that is not a plausible figure", () => {
        expect(sanitizeRates(RATES)).toEqual(RATES);
        expect(sanitizeRates({ ...RATES, policy: { date: "2026-11-16", value: 5 } })).toEqual({
            ...RATES,
            policy: null,
        });
        expect(sanitizeRates({ ...RATES, usd: { date: "yesterday", value: 5 } })).toEqual({ ...RATES, usd: null });
        expect(sanitizeRates({ ...RATES, usd: { date: "2026-11-16", value: 0 } })).toEqual({ ...RATES, usd: null });
        expect(sanitizeRates({ ...RATES, cdi: "13" })).toEqual({ ...RATES, cdi: null });
    });

    it("accepts a negative policy rate, as some central banks have had", () => {
        const negative = { ...RATES, policy: { date: "2026-11-16", value: -0.005 } };
        expect(sanitizeRates(negative)?.policy?.value).toBe(-0.005);
    });

    it.each([
        null,
        undefined,
        5,
        "rates",
        [],
        {},
        { ...RATES, fetchedAt: "now" },
        { ...RATES, market: 3 },
        { market: "BR", fetchedAt: NOW, policy: null, usd: null, cdi: null, ipca: null },
    ])("rejects %j", (value) => {
        expect(sanitizeRates(value)).toBeNull();
    });
});

describe("isFresh", () => {
    it("is true for a recent download and false once the lifetime has passed", () => {
        expect(isFresh(RATES, NOW + MARKET_TTL_MS - 1)).toBe(true);
        expect(isFresh(RATES, NOW + MARKET_TTL_MS)).toBe(false);
    });

    it("distrusts a download that seems to be from the future", () => {
        expect(isFresh(RATES, NOW - 1)).toBe(false);
    });
});

describe("which market and figure a field uses", () => {
    it("takes the figures of the Brazilian calculators from Brazil whatever the currency", () => {
        for (const source of ["selic", "usdBrl", "cdi", "ipca"] as const) {
            expect(sourceMarket(source, "EUR")?.id).toBe("BR");
            expect(sourceMarket(source, "none")?.id).toBe("BR");
        }
    });

    it("takes the policy rate and the dollar of the other calculators from the market of the currency", () => {
        expect(sourceMarket("policyRate", "EUR")?.id).toBe("EU");
        expect(sourceMarket("usdRate", "JPY")?.id).toBe("JP");
        expect(sourceMarket("policyRate", "BDT")).toBeUndefined();
        expect(sourceMarket("usdRate", "none")).toBeUndefined();
    });

    it("reads the figure each source asks for", () => {
        expect(sourceReading(RATES, "selic")).toBe(RATES.policy);
        expect(sourceReading(RATES, "policyRate")).toBe(RATES.policy);
        expect(sourceReading(RATES, "usdBrl")).toBe(RATES.usd);
        expect(sourceReading(RATES, "usdRate")).toBe(RATES.usd);
        expect(sourceReading(RATES, "cdi")).toBe(RATES.cdi);
        expect(sourceReading(RATES, "ipca")).toBe(RATES.ipca);
    });
});

describe("storage and permissions", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("asks only for the hosts the market contacts", () => {
        expect(marketPermissions(BRAZIL)).toEqual({ origins: ["https://api.bcb.gov.br/*"] });
        expect(marketPermissions(RUSSIA)).toEqual({ origins: ["https://stats.bis.org/*", "https://www.cbr.ru/*"] });
        expect(marketPermissions(marketById("PL")!)).toEqual({
            origins: ["https://static.nbp.pl/*", "https://api.nbp.pl/*"],
        });
    });

    it("keeps the rates of each market in local storage and sanitizes them on the way back", async () => {
        const stored: Record<string, unknown> = { marketRates: { BR: RATES } };
        const local = {
            get: vi.fn(async () => stored),
            set: vi.fn(async (items: Record<string, unknown>) => Object.assign(stored, items)),
            remove: vi.fn().mockResolvedValue(undefined),
        };
        vi.stubGlobal("chrome", { storage: { local } });
        expect(await loadRates()).toEqual({ BR: RATES });

        const european: MarketRates = { ...RATES, market: "EU", cdi: null, ipca: null };
        await saveRates(european);
        expect(local.set).toHaveBeenCalledWith({ marketRates: { BR: RATES, EU: european } });
        await clearRates();
        expect(local.remove).toHaveBeenCalledWith("marketRates");
    });

    it("ignores corrupted, outdated or unavailable storage", async () => {
        // The format of the first version: a single object with the Selic and the dollar.
        vi.stubGlobal("chrome", {
            storage: {
                local: { get: vi.fn().mockResolvedValue({ marketRates: { selic: 0.1, usdBrl: 5, fetchedAt: NOW } }) },
            },
        });
        expect(await loadRates()).toEqual({});
        vi.stubGlobal("chrome", {
            storage: { local: { get: vi.fn().mockResolvedValue({ marketRates: { EU: RATES, BR: "x" } }) } },
        });
        expect(await loadRates()).toEqual({});
        vi.stubGlobal("chrome", { storage: { local: { get: vi.fn().mockRejectedValue(new Error("no")) } } });
        expect(await loadRates()).toEqual({});
    });

    it("reports whether the permission of a market is granted", async () => {
        const contains = vi.fn().mockResolvedValue(true);
        vi.stubGlobal("chrome", { permissions: { contains } });
        expect(await hasMarketPermission(BRAZIL)).toBe(true);
        expect(contains).toHaveBeenCalledWith(marketPermissions(BRAZIL));
        vi.stubGlobal("chrome", { permissions: { contains: vi.fn().mockRejectedValue(new Error("no")) } });
        expect(await hasMarketPermission(BRAZIL)).toBe(false);
    });

    it("gives up only the permissions of the central bank feeds", async () => {
        const remove = vi.fn().mockResolvedValue(true);
        vi.stubGlobal("chrome", {
            permissions: {
                getAll: vi.fn().mockResolvedValue({ origins: ["https://api.bcb.gov.br/*", "https://example.com/*"] }),
                remove,
            },
        });
        await revokeMarketPermissions();
        expect(remove).toHaveBeenCalledWith({ origins: ["https://api.bcb.gov.br/*"] });

        remove.mockClear();
        vi.stubGlobal("chrome", {
            permissions: { getAll: vi.fn().mockResolvedValue({ origins: [] }), remove },
        });
        await revokeMarketPermissions();
        expect(remove).not.toHaveBeenCalled();
    });

    it("does not throw when the browser refuses to remove a permission", async () => {
        vi.stubGlobal("chrome", {
            permissions: { getAll: vi.fn().mockRejectedValue(new Error("no")), remove: vi.fn() },
        });
        await expect(revokeMarketPermissions()).resolves.toBeUndefined();
    });
});
