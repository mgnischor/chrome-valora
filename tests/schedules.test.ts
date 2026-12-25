/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/schedules.test.ts
    Description: Unit tests for the period-by-period tables and the what-if analysis.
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
import { describe, expect, it } from "vitest";
import {
    DEPRECIATION_DOUBLE_DECLINING,
    DEPRECIATION_STRAIGHT_LINE,
    DEPRECIATION_SUM_OF_YEARS,
    sacLoanPlan,
} from "../src/core/accounting";
import { CALCULATORS, getCalculator } from "../src/core/calculators";
import { futureValue, netPresentValue } from "../src/core/finance";
import {
    MAX_SCHEDULE_ROWS,
    amortizationSchedule,
    depreciationRows,
    futureValueSchedule,
    investmentSchedule,
    loanSchedule,
} from "../src/core/schedules";
import { SENSITIVITY_STEPS, sensitivity, trackableOutputs, variableFields } from "../src/core/sensitivity";
import type { Values } from "../src/core/types";

const sum = (numbers: readonly number[]) => numbers.reduce((total, value) => total + value, 0);
const column = (rows: readonly (readonly number[])[], index: number) => rows.map((row) => row[index]!);

describe("loanSchedule", () => {
    it("retires the remaining principal even on long, high-rate loans", () => {
        const rows = loanSchedule(1000, 0.1, 600)!.rows;
        const last = rows[599]!;
        expect(rows[598]![4]).toBeCloseTo(100 / 1.1, 8);
        expect(last[3]).toBeCloseTo(rows[598]![4]!, 8);
        expect(amortizationSchedule(1000, 0.1, 600)!.rows[598]![2]).toBeCloseTo(last[3]!, 8);
    });
    const monthlyRate = 0.065 / 12;
    const table = loanSchedule(200_000, monthlyRate, 360)!;

    it("has one row per month, with the payment, the interest, the principal and the balance", () => {
        expect(table.columns.map((c) => c.id)).toEqual(["period", "payment", "interest", "principal", "balance"]);
        expect(table.rows).toHaveLength(360);
        expect(table.rows[0]![0]).toBe(1);
        expect(table.rows[359]![0]).toBe(360);
    });

    it("charges the interest of the first month on the whole loan, and the same payment every month", () => {
        const first = table.rows[0]!;
        expect(first[1]).toBeCloseTo(1264.1360469859305, 8);
        expect(first[2]).toBeCloseTo(200_000 * monthlyRate, 8);
        expect(first[3]).toBeCloseTo(first[1]! - first[2]!, 8);
        for (const payment of column(table.rows, 1)) expect(payment).toBeCloseTo(first[1]!, 8);
    });

    it("repays exactly the loan: the principal parts add up to it and the last balance is zero", () => {
        expect(sum(column(table.rows, 3))).toBeCloseTo(200_000, 4);
        expect(table.rows[359]![4]).toBe(0);
    });

    it("has interest that falls and principal that rises", () => {
        const interest = column(table.rows, 2);
        const principal = column(table.rows, 3);
        for (let i = 1; i < interest.length; i += 1) {
            expect(interest[i]!).toBeLessThan(interest[i - 1]!);
            expect(principal[i]!).toBeGreaterThan(principal[i - 1]!);
        }
    });

    it("splits the loan evenly at a zero rate", () => {
        const flat = loanSchedule(12_000, 0, 24)!;
        for (const row of flat.rows) expect(row.slice(1, 4)).toEqual([500, 0, 500]);
        expect(flat.rows[23]![4]).toBe(0);
    });

    it("has no table without a term, or for a term longer than the table limit", () => {
        expect(loanSchedule(1000, 0.01, 0)).toBeNull();
        expect(loanSchedule(1000, 0.01, MAX_SCHEDULE_ROWS)).not.toBeNull();
        expect(loanSchedule(1000, 0.01, MAX_SCHEDULE_ROWS + 1)).toBeNull();
    });
});

describe("amortizationSchedule", () => {
    const monthlyRate = 0.12 / 12;
    const table = amortizationSchedule(200_000, monthlyRate, 120)!;

    it("lists Price and SAC side by side", () => {
        expect(table.columns.map((c) => c.id)).toEqual([
            "period",
            "pricePayment",
            "priceBalance",
            "sacPayment",
            "sacBalance",
        ]);
        expect(table.rows).toHaveLength(120);
    });

    it("agrees with the SAC plan of the calculator: first and last payment and total interest", () => {
        const plan = sacLoanPlan(200_000, monthlyRate, 120)!;
        const payments = column(table.rows, 3);
        expect(payments[0]).toBeCloseTo(plan.firstPayment, 8);
        expect(payments[119]).toBeCloseTo(plan.lastPayment, 8);
        expect(sum(payments) - 200_000).toBeCloseTo(plan.totalInterest, 4);
    });

    it("pays the same installment every month under Price and falls to zero under both systems", () => {
        for (const payment of column(table.rows, 1)) expect(payment).toBeCloseTo(table.rows[0]![1]!, 8);
        expect(table.rows[119]![2]).toBe(0);
        expect(table.rows[119]![4]).toBe(0);
    });
});

describe("depreciationRows", () => {
    it.each([DEPRECIATION_STRAIGHT_LINE, DEPRECIATION_DOUBLE_DECLINING, DEPRECIATION_SUM_OF_YEARS])(
        "method %i depreciates the cost down to the salvage value",
        (method) => {
            const table = depreciationRows(method, 100_000, 10_000, 5)!;
            expect(table.rows).toHaveLength(5);
            expect(sum(column(table.rows, 1))).toBeCloseTo(90_000, 6);
            expect(table.rows[4]![3]).toBeCloseTo(10_000, 6);
            for (const row of table.rows) expect(row[1]! + row[3]!).toBeCloseTo(100_000 - row[2]! + row[1]!, 6);
        }
    );

    it("matches the straight-line charge and the sum-of-the-years digits", () => {
        expect(column(depreciationRows(DEPRECIATION_STRAIGHT_LINE, 100_000, 10_000, 5)!.rows, 1)).toEqual([
            18_000, 18_000, 18_000, 18_000, 18_000,
        ]);
        const digits = column(depreciationRows(DEPRECIATION_SUM_OF_YEARS, 100_000, 10_000, 5)!.rows, 1);
        expect(digits.map((value) => Math.round(value))).toEqual([30_000, 24_000, 18_000, 12_000, 6_000]);
    });

    it("never takes the double-declining book value below the salvage value", () => {
        const book = column(depreciationRows(DEPRECIATION_DOUBLE_DECLINING, 100_000, 30_000, 6)!.rows, 3);
        for (const value of book) expect(value).toBeGreaterThanOrEqual(30_000 - 1e-9);
    });
});

describe("investmentSchedule", () => {
    const flows = [400, 400, 400, 300];
    const table = investmentSchedule(0.1, 1000, flows)!;

    it("starts with the outlay as period 0", () => {
        expect(table.rows[0]).toEqual([0, -1000, -1000, -1000, -1000]);
        expect(table.rows).toHaveLength(5);
    });

    it("ends with the net present value in the discounted total and the plain total in the other", () => {
        const last = table.rows[4]!;
        expect(last[3]).toBe(500);
        expect(last[4]).toBeCloseTo(netPresentValue(0.1, 1000, flows), 10);
    });

    it("discounts each flow by its period", () => {
        expect(table.rows[1]![2]).toBeCloseTo(400 / 1.1, 10);
        expect(table.rows[3]![2]).toBeCloseTo(400 / 1.1 ** 3, 10);
    });
});

describe("futureValueSchedule", () => {
    it("has one row per year, ending with the future value, the deposits and the interest", () => {
        const table = futureValueSchedule(10_000, 500, 0.07, 10, 12)!;
        expect(table.rows).toHaveLength(10);
        const last = table.rows[9]!;
        const total = futureValue(10_000, 0.07 / 12, 120, 500)!;
        expect(last[3]).toBeCloseTo(total, 6);
        expect(last[1]).toBe(10_000 + 500 * 120);
        expect(last[1]! + last[2]!).toBeCloseTo(total, 6);
    });

    it("ends at exactly the term when it is not a whole number of years", () => {
        const table = futureValueSchedule(1_000, 0, 0.1, 2.5, 1)!;
        expect(column(table.rows, 0)).toEqual([1, 2, 2.5]);
        expect(table.rows[2]![3]).toBeCloseTo(1_000 * 1.1 ** 2.5, 8);
    });
});

describe("calculators with a schedule", () => {
    const withSchedule = CALCULATORS.map((item) => getCalculator(item.id)).filter((c) => c.schedule !== undefined);

    it("includes financial schedules and statistical tables", () => {
        expect(withSchedule.map((calculator) => calculator.id).sort()).toEqual([
            "amortization",
            "depreciation",
            "futureValue",
            "investment",
            "loan",
            "regression",
            "smoothing",
            "summaryStats",
        ]);
    });

    it.each(withSchedule.map((calculator) => calculator.id))(
        "%s: gives a table of finite numbers for the example",
        (id) => {
            const calculator = getCalculator(id);
            const values = Object.fromEntries(calculator.fields.map((field) => [field.id, field.example]));
            const table = calculator.schedule!(values)!;
            expect(table.rows.length).toBeGreaterThan(0);
            expect(new Set(table.columns.map((c) => c.id)).size).toBe(table.columns.length);
            expect(table.chart).toBeGreaterThanOrEqual(0);
            expect(table.chart).toBeLessThan(table.columns.length);
            for (const row of table.rows) {
                expect(row).toHaveLength(table.columns.length);
                for (const value of row) expect(Number.isFinite(value)).toBe(true);
            }
        }
    );
});

describe("what-if analysis", () => {
    const roi = getCalculator("roi");
    const values: Values = { invested: 10_000, returned: 12_500 };

    it("offers the numeric inputs and the numeric outputs", () => {
        expect(variableFields(getCalculator("selicYield")).map((field) => field.id)).toEqual([
            "amount",
            "months",
            "selic",
            "percentOfRate",
        ]);
        expect(variableFields(getCalculator("investment")).map((field) => field.id)).toEqual([
            "rate",
            "initialInvestment",
        ]);
        expect(trackableOutputs(getCalculator("fleuriet"))).not.toContain("structure");
        expect(trackableOutputs(roi)[0]).toBe("roi");
    });

    it("recalculates the result with the input 20 % and 10 % lower and higher", () => {
        const rows = sensitivity(roi, values, "returned", "roi")!;
        expect(rows.map((row) => row.change)).toEqual([...SENSITIVITY_STEPS]);
        expect(rows.map((row) => row.input)).toEqual([10_000, 11_250, 12_500, 13_750, 15_000]);
        expect(rows.map((row) => row.result)).toEqual([0, 0.125, 0.25, 0.375, 0.5]);
    });

    it("follows any output and keeps the other inputs fixed", () => {
        const rows = sensitivity(roi, values, "invested", "netProfit")!;
        expect(rows.map((row) => row.input)).toEqual([8_000, 9_000, 10_000, 11_000, 12_000]);
        expect(rows.map((row) => row.result)).toEqual([4_500, 3_500, 2_500, 1_500, 500]);
    });

    it("rounds an integer input and leaves out results the field would not accept", () => {
        const loan = getCalculator("loan");
        const rows = sensitivity(
            loan,
            { principal: 200_000, annualRate: 0.065, termMonths: 595 },
            "termMonths",
            "monthlyPayment"
        )!;
        expect(rows.map((row) => row.input)).toEqual([476, 536, 595, 655, 714]);
        // 714 months is above the 600 the field accepts.
        expect(rows[4]!.result).toBeNull();
        expect(rows[3]!.result).toBeNull();
        expect(rows[0]!.result).not.toBeNull();
    });

    it("reports an undefined result as null", () => {
        const rows = sensitivity(roi, { invested: 10_000, returned: 12_500 }, "invested", "roi", [-1])!;
        // Zero invested is not accepted by the field, so the row is empty rather than a division by zero.
        expect(rows).toEqual([{ change: -1, input: 0, result: null }]);
    });

    it("cannot vary an input that is zero, a choice, a list or unknown", () => {
        expect(sensitivity(roi, { invested: 10_000, returned: 0 }, "returned", "roi")).toBeNull();
        expect(
            sensitivity(getCalculator("loan"), { principal: 1, annualRate: 0.1, termMonths: 12 }, "nope", "totalPaid")
        ).toBeNull();
        expect(sensitivity(roi, values, "returned", "nope")).toBeNull();
        const investment = getCalculator("investment");
        const flows: Values = { rate: 0.1, initialInvestment: 1000, cashFlows: [400, 400] };
        expect(sensitivity(investment, flows, "cashFlows", "npv")).toBeNull();
        const depreciation = getCalculator("depreciation");
        const asset: Values = { cost: 1000, salvage: 100, lifeYears: 5, method: 1, year: 2 };
        expect(sensitivity(depreciation, asset, "method", "charge")).toBeNull();
    });
});
