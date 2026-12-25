/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/metrics.ts
    Description: Additional financial, investment and operating calculators.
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

import { withinBounds } from "./inputs";
import type { Calculator, FieldSpec, GroupId, ValueKind } from "./types";

function field(kind: FieldSpec["kind"], bounds: Pick<FieldSpec, "min" | "minExclusive" | "max">) {
    return <K extends string>(id: K, example: number) => ({ id, kind, example, ...bounds });
}

const signed = field("currency", {});
const amount = field("currency", { min: 0 });
const positive = field("currency", { min: 0, minExclusive: true });
const count = field("integer", { min: 1 });
const share = field("percent", { min: 0, max: 1 });
const rate = field("percent", { min: -1, minExclusive: true });
const positiveRate = field("percent", { min: 0, minExclusive: true });

// Use the zero-rate limit and avoid subtracting nearly equal powers at low rates.
function annuityFactor(rate: number, years: number): number {
    return rate === 0 ? years : -Math.expm1(-years * Math.log1p(rate)) / rate;
}

function accumulationFactor(rate: number, years: number): number {
    return rate === 0 ? years : Math.expm1(years * Math.log1p(rate)) / rate;
}

/** Bind a single result to the numeric fields declared by this calculator. */
function metric<Id extends string, Key extends string>(
    id: Id,
    group: GroupId,
    kind: ValueKind,
    fields: (FieldSpec & { id: Key })[],
    compute: (inputs: Record<Key, number>) => number | null
): Calculator & { id: Id } {
    return {
        id, group, fields,
        outputs: [{ id: "value", kind }],
        calculate(values) {
            const inputs = {} as Record<Key, number>;
            for (const field of fields) {
                const value = values[field.id];
                if (
                    typeof value !== "number" ||
                    !withinBounds(field, value) ||
                    (field.kind === "integer" && !Number.isInteger(value))
                ) return { value: null };
                inputs[field.id] = value;
            }
            const value = compute(inputs);
            return { value: Number.isFinite(value) ? value : null };
        },
    };
}

export const METRICS = [
    metric("simpleInterest", "investment", "currency", [
        amount("initial", 1000),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ initial, rate, years }) => initial * rate * years),
    metric("lumpSumPV", "investment", "currency", [
        amount("final", 1210),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ final, rate, years }) => final * Math.exp(-years * Math.log1p(rate))),
    metric("ordinaryPV", "investment", "currency", [
        amount("payment", 100),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ payment, rate, years }) => payment * annuityFactor(rate, years)),
    metric("duePV", "investment", "currency", [
        amount("payment", 100),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ payment, rate, years }) => payment * (1 + rate) * annuityFactor(rate, years)),
    metric("dueFV", "investment", "currency", [
        amount("payment", 100),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ payment, rate, years }) => payment * (1 + rate) * accumulationFactor(rate, years)),
    metric("sinkingFund", "investment", "currency", [
        amount("final", 1210),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ final, rate, years }) => final / accumulationFactor(rate, years)),
    metric("capitalRecovery", "investment", "currency", [
        amount("initial", 1000),
        rate("rate", 0.1),
        count("years", 2),
    ], ({ initial, rate, years }) => initial / annuityFactor(rate, years)),
    metric("perpetuity", "investment", "currency", [
        amount("payment", 100),
        positiveRate("rate", 0.1),
    ], ({ payment, rate }) => payment / rate),
    metric("growingPerpetuity", "investment", "currency", [
        amount("payment", 100),
        rate("rate", 0.1),
        rate("growth", 0.05),
    ], ({ payment, rate, growth }) => rate > growth ? payment / (rate - growth) : null),
    metric("doublingTime", "investment", "number", [
        positiveRate("rate", 0.1),
    ], ({ rate }) => Math.LN2 / Math.log1p(rate)),
    metric("enterpriseValue", "returns", "currency", [
        amount("equityValue", 3000),
        amount("debt", 1000),
        amount("cash", 200),
    ], ({ equityValue, debt, cash }) => equityValue + debt - cash),
    metric("evEbitda", "returns", "multiple", [
        amount("equityValue", 3000),
        amount("debt", 1000),
        amount("cash", 200),
        signed("ebit", 400),
        amount("da", 100),
    ], ({ equityValue, debt, cash, ebit, da }) => ebit + da > 0 ? (equityValue + debt - cash) / (ebit + da) : null),
    metric("evSales", "returns", "multiple", [
        amount("equityValue", 3000),
        amount("debt", 1000),
        amount("cash", 200),
        positive("sales", 5000),
    ], ({ equityValue, debt, cash, sales }) => (equityValue + debt - cash) / sales),
    metric("priceEarnings", "returns", "multiple", [
        amount("equityValue", 3000),
        positive("income", 300),
    ], ({ equityValue, income }) => equityValue / income),
    metric("priceBook", "returns", "multiple", [
        amount("equityValue", 3000),
        positive("equity", 2000),
    ], ({ equityValue, equity }) => equityValue / equity),
    metric("priceSales", "returns", "multiple", [
        amount("equityValue", 3000),
        positive("sales", 5000),
    ], ({ equityValue, sales }) => equityValue / sales),
    metric("fcfeYield", "returns", "percent", [
        signed("fcfe", 240),
        positive("equityValue", 3000),
    ], ({ fcfe, equityValue }) => fcfe / equityValue),
    metric("fcffYield", "returns", "percent", [
        signed("fcff", 350),
        amount("equityValue", 3000),
        amount("debt", 1000),
        amount("cash", 200),
    ], ({ fcff, equityValue, debt, cash }) => equityValue + debt > cash ? fcff / (equityValue + debt - cash) : null),
    metric("residualIncome", "returns", "currency", [
        signed("income", 300),
        amount("equity", 2000),
        rate("ke", 0.12),
    ], ({ income, equity, ke }) => income - equity * ke),
    metric("roce", "returns", "percent", [
        signed("ebit", 400),
        amount("assets", 4000),
        amount("shortDebt", 800),
    ], ({ ebit, assets, shortDebt }) => assets > shortDebt ? ebit / (assets - shortDebt) : null),
    metric("netDebt", "liquidity", "currency", [
        amount("debt", 1000),
        amount("cash", 200),
    ], ({ debt, cash }) => debt - cash),
    metric("netLeverage", "liquidity", "multiple", [
        amount("debt", 1000),
        amount("cash", 200),
        signed("ebit", 400),
        amount("da", 100),
    ], ({ debt, cash, ebit, da }) => ebit + da > 0 ? (debt - cash) / (ebit + da) : null),
    metric("debtAssets", "liquidity", "percent", [
        amount("debt", 1000),
        positive("assets", 4000),
    ], ({ debt, assets }) => debt / assets),
    metric("equityRatio", "liquidity", "percent", [
        amount("equity", 2000),
        positive("assets", 4000),
    ], ({ equity, assets }) => equity / assets),
    metric("shortLiabilityShare", "liquidity", "percent", [
        amount("shortDebt", 800),
        positive("liabilities", 2000),
    ], ({ shortDebt, liabilities }) => shortDebt / liabilities),
    metric("fixedCoverage", "liquidity", "ratio", [
        amount("funds", 3200),
        positive("fixed", 2500),
    ], ({ funds, fixed }) => funds / fixed),
    metric("cashDebt", "liquidity", "percent", [
        amount("cash", 200),
        positive("debt", 1000),
    ], ({ cash, debt }) => cash / debt),
    metric("workingIntensity", "liquidity", "percent", [
        signed("working", 500),
        positive("sales", 5000),
    ], ({ working, sales }) => working / sales),
    metric("defensiveInterval", "liquidity", "days", [
        amount("cash", 200),
        amount("ar", 500),
        count("days", 365),
        amount("cogs", 3000),
        amount("expenses", 900),
    ], ({ cash, ar, days, cogs, expenses }) => (cash + ar) * days / (cogs + expenses)),
    metric("cashRunway", "liquidity", "days", [
        amount("cash", 200),
        count("days", 365),
        positive("expenses", 900),
    ], ({ cash, days, expenses }) => cash * days / expenses),
    metric("receivableTurnover", "accounting", "multiple", [
        amount("sales", 5000),
        positive("avgAr", 500),
    ], ({ sales, avgAr }) => sales / avgAr),
    metric("payableTurnover", "accounting", "multiple", [
        amount("cogs", 3000),
        positive("payables", 400),
    ], ({ cogs, payables }) => cogs / payables),
    metric("operatingCycle", "accounting", "days", [
        amount("avgStock", 600),
        positive("cogs", 3000),
        amount("avgAr", 500),
        positive("sales", 5000),
        count("days", 365),
    ], ({ avgStock, cogs, avgAr, sales, days }) => (avgStock / cogs + avgAr / sales) * days),
    metric("gmroi", "accounting", "multiple", [
        amount("sales", 5000),
        amount("cogs", 3000),
        positive("avgStock", 600),
    ], ({ sales, cogs, avgStock }) => (sales - cogs) / avgStock),
    metric("capitalTurnover", "accounting", "multiple", [
        amount("sales", 5000),
        positive("capital", 3000),
    ], ({ sales, capital }) => sales / capital),
    metric("equityTurnover", "accounting", "multiple", [
        amount("sales", 5000),
        positive("equity", 2000),
    ], ({ sales, equity }) => sales / equity),
    metric("capexIntensity", "accounting", "percent", [
        amount("capex", 250),
        positive("sales", 5000),
    ], ({ capex, sales }) => capex / sales),
    metric("reinvestment", "accounting", "percent", [
        amount("capex", 250),
        amount("da", 100),
        signed("change", 30),
        positive("nopat", 300),
    ], ({ capex, da, change, nopat }) => (capex - da + change) / nopat),
    metric("retainedAssets", "accounting", "percent", [
        signed("retained", 700),
        positive("assets", 4000),
    ], ({ retained, assets }) => retained / assets),
    metric("taxShield", "accounting", "currency", [
        amount("interest", 80),
        share("tax", 0.25),
    ], ({ interest, tax }) => interest * tax),
    metric("totalContribution", "profitability", "currency", [
        count("units", 50),
        amount("price", 100),
        amount("variable", 40),
    ], ({ units, price, variable }) => units * (price - variable)),
    metric("volumeProfit", "profitability", "currency", [
        count("units", 50),
        amount("price", 100),
        amount("variable", 40),
        amount("fixedCost", 1800),
    ], ({ units, price, variable, fixedCost }) => units * (price - variable) - fixedCost),
    metric("safetyMargin", "profitability", "percent", [
        positive("sales", 5000),
        amount("variableTotal", 2000),
        amount("fixedCost", 1800),
    ], ({ sales, variableTotal, fixedCost }) => sales > variableTotal ? 1 - fixedCost / (sales - variableTotal) : null),
    metric("targetPrice", "profitability", "currency", [
        amount("target", 600),
        amount("fixedCost", 1800),
        count("units", 50),
        amount("variable", 40),
    ], ({ target, fixedCost, units, variable }) => (target + fixedCost) / units + variable),
    metric("costCeiling", "profitability", "currency", [
        amount("price", 100),
        share("margin", 0.2),
        share("commission", 0.1),
        share("taxes", 0.15),
    ], ({ price, margin, commission, taxes }) => {
        const remaining = 1 - (margin + commission + taxes);
        if (Math.abs(remaining) <= Number.EPSILON) return 0;
        return remaining > 0 ? price * remaining : null;
    }),
    metric("fixedBudget", "profitability", "currency", [
        amount("sales", 5000),
        amount("variableTotal", 2000),
        amount("target", 600),
    ], ({ sales, variableTotal, target }) => sales - variableTotal - target),
    metric("commissionCost", "profitability", "currency", [
        count("units", 50),
        amount("price", 100),
        share("commission", 0.1),
    ], ({ units, price, commission }) => units * price * commission),
    metric("netUnit", "profitability", "currency", [
        amount("price", 100),
        share("taxes", 0.15),
        share("commission", 0.1),
    ], ({ price, taxes, commission }) => price * (1 - (taxes + commission))),
    metric("fullCost", "profitability", "currency", [
        amount("variable", 40),
        amount("fixedCost", 1800),
        count("units", 50),
    ], ({ variable, fixedCost, units }) => variable + fixedCost / units),
    metric("fcffMargin", "profitability", "percent", [
        signed("fcff", 350),
        positive("sales", 5000),
    ], ({ fcff, sales }) => fcff / sales),
] as const;
