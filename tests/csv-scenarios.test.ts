/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/csv-scenarios.test.ts
    Description: Unit tests for CSV export and for saved scenarios.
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
import { getCalculator } from "../src/core/calculators";
import { BYTE_ORDER_MARK, csvCellText, csvDelimiter, csvText } from "../src/shared/csv";
import {
    MAX_SCENARIOS_PER_CALCULATOR,
    addScenario,
    loadScenarios,
    sanitizeScenarios,
    saveScenarios,
    scenariosOf,
    valuesFit,
    type Scenario,
} from "../src/shared/scenarios";

describe("csvDelimiter", () => {
    it("is a semicolon where the decimal mark is a comma, and a comma otherwise", () => {
        expect(csvDelimiter(",")).toBe(";");
        expect(csvDelimiter(".")).toBe(",");
    });
});

describe("csvCellText", () => {
    it("preserves large integers without rounding or overflowing", () => {
        expect(csvCellText(Number.MAX_SAFE_INTEGER, ",", ".")).toBe("9007199254740991");
        expect(csvCellText(Number.MAX_VALUE, ";", ",")).toBe("1,7976931348623157e+308");
    });

    it("writes fractions with the decimal mark of the language and suppresses rounding noise", () => {
        expect(csvCellText(1234.5, ",", ".")).toBe("1234.5");
        expect(csvCellText(1234.5, ";", ",")).toBe("1234,5");
        expect(csvCellText(0.1 + 0.2, ",", ".")).toBe("0.3");
        expect(csvCellText(-0.0125, ",", ".")).toBe("-0.0125");
        expect(csvCellText(1e-7, ",", ".")).toBe("1e-7");
    });

    it("leaves a cell empty for nothing or for a number that is not finite", () => {
        expect(csvCellText(null, ",", ".")).toBe("");
        expect(csvCellText(Number.NaN, ",", ".")).toBe("");
        expect(csvCellText(Infinity, ",", ".")).toBe("");
    });

    it("quotes text that holds the delimiter, a quote or a line break", () => {
        expect(csvCellText("plain", ",", ".")).toBe("plain");
        expect(csvCellText("a,b", ",", ".")).toBe('"a,b"');
        expect(csvCellText("a;b", ";", ",")).toBe('"a;b"');
        expect(csvCellText("a,b", ";", ",")).toBe("a,b");
        expect(csvCellText('say "hi"', ",", ".")).toBe('"say ""hi"""');
        expect(csvCellText("two\nlines", ",", ".")).toBe('"two\nlines"');
    });

    it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tcmd", "\rcmd", "\ncmd", "  =1+1", "  @SUM(A1)"])(
        "stops a spreadsheet from running %j as a formula",
        (text) => {
            expect(csvCellText(text, ",", ".").replace(/^"/, "")).toMatch(/^'/);
        }
    );
});

describe("csvText", () => {
    it("joins rows with CRLF, starts with a byte order mark and ends with a line break", () => {
        const text = csvText(
            [
                ["Period", "Payment"],
                [1, 1264.136],
            ],
            "."
        );
        expect(text).toBe(`${BYTE_ORDER_MARK}Period,Payment\r\n1,1264.136\r\n`);
    });

    it("uses semicolons and decimal commas for a language that writes a decimal comma", () => {
        expect(csvText([["a", 1.5, null, "x;y"]], ",")).toBe(`${BYTE_ORDER_MARK}a;1,5;;"x;y"\r\n`);
    });

    it("keeps non-Latin text as it is", () => {
        expect(csvText([["期間", "مدفوعات"]], ".")).toContain("期間,مدفوعات");
    });
});

const roi = getCalculator("roi");
const saved = (overrides: Partial<Scenario> = {}): Scenario => ({
    id: "a1",
    calculator: "roi",
    name: "Base",
    values: { invested: 10_000, returned: 12_500 },
    savedAt: 1000,
    ...overrides,
});

describe("valuesFit", () => {
    it("accepts values the calculator would accept", () => {
        expect(valuesFit(roi, { invested: 10_000, returned: 0 })).toBe(true);
        expect(valuesFit(getCalculator("investment"), { rate: 0.1, initialInvestment: 1000, cashFlows: [1, 2] })).toBe(
            true
        );
        expect(valuesFit(getCalculator("loan"), { principal: 1, annualRate: 0.1, termMonths: 12 })).toBe(true);
    });

    it("rejects a missing, out-of-range, non-integer or wrong-typed value", () => {
        expect(valuesFit(roi, { invested: 10_000 })).toBe(false);
        expect(valuesFit(roi, { invested: 0, returned: 1 })).toBe(false);
        expect(valuesFit(roi, { invested: Number.NaN, returned: 1 })).toBe(false);
        expect(valuesFit(getCalculator("loan"), { principal: 1, annualRate: 0.1, termMonths: 12.5 })).toBe(false);
        expect(valuesFit(getCalculator("loan"), { principal: 1, annualRate: 0.1, termMonths: 601 })).toBe(false);
        expect(valuesFit(getCalculator("investment"), { rate: 0.1, initialInvestment: 1, cashFlows: 5 })).toBe(false);
        expect(valuesFit(getCalculator("investment"), { rate: 0.1, initialInvestment: 1, cashFlows: [] })).toBe(false);
        expect(
            valuesFit(getCalculator("investment"), {
                rate: 0.1,
                initialInvestment: 1,
                cashFlows: [1, Number.NaN],
            })
        ).toBe(false);
        expect(
            valuesFit(getCalculator("depreciation"), { cost: 1000, salvage: 0, lifeYears: 5, method: 9, year: 1 })
        ).toBe(false);
    });
});

describe("sanitizeScenarios", () => {
    it("keeps valid scenarios and trims long names", () => {
        const long = "x".repeat(100);
        const [first] = sanitizeScenarios([saved({ name: long })]);
        expect(first!.name).toHaveLength(40);
        expect(sanitizeScenarios([saved(), saved({ id: "b2" })])).toHaveLength(2);
    });

    it("drops anything malformed, for an unknown calculator, or that the calculator no longer accepts", () => {
        expect(sanitizeScenarios("x")).toEqual([]);
        expect(sanitizeScenarios(null)).toEqual([]);
        expect(
            sanitizeScenarios([
                null,
                5,
                saved({ calculator: "nope" }),
                saved({ values: { invested: -1, returned: 1 } }),
                saved({ id: 3 as unknown as string }),
                saved({ savedAt: "now" as unknown as number }),
                { ...saved(), values: null },
            ])
        ).toEqual([]);
    });
});

describe("addScenario and scenariosOf", () => {
    it("adds a scenario and lists those of a calculator, oldest first", () => {
        const first = saved({ id: "1", savedAt: 20 });
        const other = saved({ id: "2", calculator: "loan", savedAt: 10 });
        const added = addScenario([first, other], saved({ id: "3", savedAt: 5 }));
        expect(added.replaced).toBe(false);
        expect(scenariosOf(added.scenarios, "roi").map((s) => s.id)).toEqual(["3", "1"]);
        expect(scenariosOf(added.scenarios, "loan").map((s) => s.id)).toEqual(["2"]);
    });

    it("replaces the oldest scenario of a calculator when it already has the maximum, and no other calculator's", () => {
        let list: Scenario[] = [saved({ id: "loan", calculator: "loan", savedAt: 1 })];
        for (let i = 0; i < MAX_SCENARIOS_PER_CALCULATOR; i += 1) {
            list = addScenario(list, saved({ id: `s${i}`, savedAt: 100 + i })).scenarios;
        }
        const result = addScenario(list, saved({ id: "new", savedAt: 999 }));
        expect(result.replaced).toBe(true);
        const ids = scenariosOf(result.scenarios, "roi").map((s) => s.id);
        expect(ids).toHaveLength(MAX_SCENARIOS_PER_CALCULATOR);
        expect(ids).not.toContain("s0");
        expect(ids).toContain("new");
        expect(scenariosOf(result.scenarios, "loan")).toHaveLength(1);
    });
});

describe("storage", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("keeps the scenarios in local storage and sanitizes them on the way back", async () => {
        const set = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal("chrome", {
            storage: { local: { get: vi.fn().mockResolvedValue({ scenarios: [saved(), { id: "bad" }] }), set } },
        });
        expect(await loadScenarios()).toEqual([saved()]);
        await saveScenarios([saved()]);
        expect(set).toHaveBeenCalledWith({ scenarios: [saved()] });
    });

    it("treats unavailable storage as no scenarios", async () => {
        vi.stubGlobal("chrome", { storage: { local: { get: vi.fn().mockRejectedValue(new Error("no")) } } });
        expect(await loadScenarios()).toEqual([]);
    });
});
