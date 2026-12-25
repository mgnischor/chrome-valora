/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/markets.test.ts
    Description: Unit tests for the registry of markets and its agreement with the manifest.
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
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CALCULATORS, getCalculator } from "../src/core/calculators";
import {
    BRAZIL,
    MARKETS,
    allMarketOrigins,
    marketBanks,
    marketById,
    marketForCurrency,
    marketOrigins,
    marketProvides,
} from "../src/shared/markets";
import { CURRENCIES } from "../src/shared/settings";
import { SOURCE_ORIGINS } from "../src/shared/sources";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(ROOT, "public", "manifest.json"), "utf8")) as {
    optional_host_permissions: string[];
    content_security_policy: { extension_pages: string };
};

describe("MARKETS", () => {
    it("has one market per id and per currency", () => {
        expect(new Set(MARKETS.map((market) => market.id)).size).toBe(MARKETS.length);
        expect(new Set(MARKETS.map((market) => market.currency)).size).toBe(MARKETS.length);
    });

    it("only uses currencies that the settings offer", () => {
        for (const market of MARKETS) expect(CURRENCIES, market.id).toContain(market.currency);
    });

    it("gives every market at least one feed", () => {
        for (const market of MARKETS) expect(market.policy !== null || market.fx !== null, market.id).toBe(true);
    });

    it("includes the market of Brazil, whose figures the Brazilian calculators always use", () => {
        expect(marketById(BRAZIL)?.currency).toBe("BRL");
        expect(marketById(BRAZIL)?.policy).toEqual({ kind: "bcb" });
        expect(marketById(BRAZIL)?.fx).toEqual({ kind: "bcb" });
    });

    it("uses the central bank's own feed where it has one and the BIS for policy rates elsewhere", () => {
        expect(marketForCurrency("EUR")?.policy).toEqual({ kind: "ecb" });
        expect(marketForCurrency("USD")?.policy).toEqual({ kind: "nyfed" });
        expect(marketForCurrency("GBP")?.policy).toEqual({ kind: "boe" });
        expect(marketForCurrency("CAD")?.policy).toEqual({ kind: "boc" });
        expect(marketForCurrency("PLN")?.policy).toEqual({ kind: "nbp" });
        expect(marketForCurrency("INR")?.policy).toEqual({ kind: "bis", area: "IN" });
        expect(marketForCurrency("JPY")?.fx).toEqual({ kind: "frankfurter", currency: "JPY" });
        expect(marketForCurrency("RUB")?.fx).toEqual({ kind: "cbr" });
    });

    it("has no market for a currency without a public feed", () => {
        expect(marketForCurrency("BDT")).toBeUndefined();
        expect(marketForCurrency("NGN")).toBeUndefined();
        expect(marketForCurrency("none")).toBeUndefined();
    });
});

describe("market helpers", () => {
    it("lists the origins a market contacts, without repeats", () => {
        expect(marketOrigins(marketById("BR")!)).toEqual(["https://api.bcb.gov.br"]);
        expect(marketOrigins(marketById("RU")!)).toEqual(["https://stats.bis.org", "https://www.cbr.ru"]);
        expect(marketOrigins(marketById("US")!)).toEqual(["https://markets.newyorkfed.org"]);
        expect(marketOrigins(marketById("IN")!)).toEqual(["https://stats.bis.org", "https://api.frankfurter.dev"]);
    });

    it("names the institutions, without repeats", () => {
        expect(marketBanks(marketById("BR")!)).toBe("BCB");
        expect(marketBanks(marketById("RU")!)).toBe("BIS, CBR");
        expect(marketBanks(marketById("EU")!)).toBe("ECB");
        expect(marketBanks(marketById("ID")!)).toBe("ECB");
    });

    it("says which figures a market can provide", () => {
        const brazil = marketById("BR")!;
        const europe = marketById("EU")!;
        const ukraine = marketById("UA")!;
        const america = marketById("US")!;
        expect(marketProvides(brazil, "selic")).toBe(true);
        expect(marketProvides(brazil, "cdi")).toBe(true);
        expect(marketProvides(europe, "cdi")).toBe(false);
        expect(marketProvides(europe, "ipca")).toBe(false);
        expect(marketProvides(ukraine, "policyRate")).toBe(false);
        expect(marketProvides(ukraine, "usdRate")).toBe(true);
        expect(marketProvides(america, "usdRate")).toBe(false);
        expect(marketProvides(america, "policyRate")).toBe(true);
    });

    it("lists every origin once", () => {
        const origins = allMarketOrigins();
        expect(new Set(origins).size).toBe(origins.length);
        for (const origin of origins) expect(SOURCE_ORIGINS).toContain(origin);
    });
});

describe("the manifest", () => {
    it("asks for optional access to exactly the origins the feeds use", () => {
        expect(new Set(manifest.optional_host_permissions)).toEqual(
            new Set(SOURCE_ORIGINS.map((origin) => `${origin}/*`))
        );
        expect(new Set(allMarketOrigins())).toEqual(new Set(SOURCE_ORIGINS));
    });

    it("lets the popup connect to exactly those origins and nowhere else", () => {
        const connect = /connect-src ([^;]+)/.exec(manifest.content_security_policy.extension_pages)?.[1]?.split(" ");
        expect(new Set(connect)).toEqual(new Set(SOURCE_ORIGINS));
    });

    it("asks for no host permission at install time", () => {
        const required = JSON.parse(readFileSync(path.join(ROOT, "public", "manifest.json"), "utf8")) as Record<
            string,
            unknown
        >;
        expect(required.host_permissions).toBeUndefined();
        expect(required.permissions).toEqual(["storage"]);
    });
});

describe("calculators that fill fields from a market", () => {
    it("only use sources that a market can provide", () => {
        const sources = CALCULATORS.map((item) => getCalculator(item.id)).flatMap((calculator) =>
            calculator.fields.flatMap((field) => (field.source ? [field.source] : []))
        );
        expect(new Set(sources)).toEqual(new Set(["selic", "usdBrl", "cdi", "ipca", "policyRate", "usdRate"]));
    });

    it("never mix Brazilian and general sources in one calculator, which fills its fields from one market", () => {
        for (const calculator of CALCULATORS.map((item) => getCalculator(item.id))) {
            const sources = calculator.fields.flatMap((field) => (field.source ? [field.source] : []));
            const general = sources.filter((source) => source === "policyRate" || source === "usdRate").length;
            expect(general === 0 || general === sources.length, calculator.id).toBe(true);
        }
    });
});
