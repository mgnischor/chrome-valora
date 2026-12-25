/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/metrics.test.ts
    Description: Reference examples and edge cases for the additional financial calculators.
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

import { expect, it } from "vitest";
import { getCalculator } from "../src/core/calculators";
import { METRICS } from "../src/core/metrics";

const expected: Record<(typeof METRICS)[number]["id"], number> = {
    simpleInterest: 200,
    lumpSumPV: 1000,
    ordinaryPV: 173.55371900826447,
    duePV: 190.9090909091,
    dueFV: 231,
    sinkingFund: 576.190476190476,
    capitalRecovery: 576.190476190476,
    perpetuity: 1000,
    growingPerpetuity: 2000,
    doublingTime: 7.27254089734,
    enterpriseValue: 3800,
    evEbitda: 7.6,
    evSales: 0.76,
    priceEarnings: 10,
    priceBook: 1.5,
    priceSales: 0.6,
    fcfeYield: 0.08,
    fcffYield: 0.09210526315789,
    residualIncome: 60,
    roce: 0.125,
    netDebt: 800,
    netLeverage: 1.6,
    debtAssets: 0.25,
    equityRatio: 0.5,
    shortLiabilityShare: 0.4,
    fixedCoverage: 1.28,
    cashDebt: 0.2,
    workingIntensity: 0.1,
    defensiveInterval: 65.51282051282,
    cashRunway: 81.1111111111,
    receivableTurnover: 10,
    payableTurnover: 7.5,
    operatingCycle: 109.5,
    gmroi: 3.33333333333,
    capitalTurnover: 1.66666666667,
    equityTurnover: 2.5,
    capexIntensity: 0.05,
    reinvestment: 0.6,
    retainedAssets: 0.175,
    taxShield: 20,
    totalContribution: 3000,
    volumeProfit: 1200,
    safetyMargin: 0.4,
    targetPrice: 88,
    costCeiling: 55,
    fixedBudget: 2400,
    commissionCost: 500,
    netUnit: 75,
    fullCost: 76,
    fcffMargin: 0.07,
};

it.each(METRICS)("$id matches the reference example", (calculator) => {
    const inputs = Object.fromEntries(calculator.fields.map(({ id, example }) => [id, example]));
    expect(calculator.calculate(inputs).value).toBeCloseTo(expected[calculator.id], 8);
});

it.each(["ordinaryPV", "duePV", "dueFV", "capitalRecovery", "sinkingFund"])(
    "%s handles zero and very small annual rates",
    (id) => {
        for (const rate of [0, 1e-13]) {
            const result = getCalculator(id).calculate({ payment: 100, initial: 400, final: 400, years: 2, rate });
            expect(result.value).toBeCloseTo(200, 8);
        }
    }
);

it("omits undefined or economically invalid results", () => {
    expect(getCalculator("growingPerpetuity").calculate({ payment: 1, rate: 0.05, growth: 0.05 }).value).toBeNull();
    expect(getCalculator("netLeverage").calculate({ debt: 80, cash: 10, ebit: -10, da: 10 }).value).toBeNull();
    expect(getCalculator("defensiveInterval").calculate({ cash: 10, ar: 5, days: 30, cogs: 0, expenses: 0 }).value).toBeNull();
    expect(getCalculator("costCeiling").calculate({ price: 10, margin: 0.6, commission: 0.3, taxes: 0.2 }).value).toBeNull();
});
