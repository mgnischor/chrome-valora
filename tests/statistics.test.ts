/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/statistics.test.ts
    Description: Statistical reference examples, distribution tails, input constraints and degenerate samples.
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
import { getCalculator } from "../src/core/calculators";
import { criticalValue, discrete, normalTail, studentP } from "../src/core/distributions";
import { evaluate, readInputs } from "../src/core/inputs";
import { sensitivity } from "../src/core/sensitivity";
import { STATISTICS } from "../src/core/statistics";
import type { Values } from "../src/core/types";
import { valuesFit } from "../src/shared/scenarios";

function run(id: string, values: Values) {
    return getCalculator(id).calculate(values);
}

describe("statistical summaries", () => {
    it("calculates frequencies in sorted order without reordering the input", () => {
        const x = Object.freeze([5, 2, 5, 8]);
        expect(run("summaryStats", { x })).toEqual({
            mean: 5,
            median: 5,
            mode: 5,
            min: 2,
            max: 8,
            range: 6,
            sum: 20,
            n: 4,
        });
        expect(getCalculator("summaryStats").schedule!({ x })!.rows).toEqual([
            [2, 1, 0.25, 0.25],
            [5, 2, 0.5, 0.75],
            [8, 1, 0.25, 1],
        ]);
        expect(run("summaryStats", { x: [1, 2, 2, 1] }).mode).toBeNull();
        expect(run("summaryStats", { x: [1, 2, 3] }).mode).toBeNull();
        expect(run("summaryStats", { x: [1e15, 0.01, -1e15] }).sum).toBe(0.01);
    });

    it("separates sample and population moments, including very large offsets", () => {
        const stats = run("dispersion", { x: [2, 4, 4, 4, 5, 5, 7, 9] });
        expect(stats).toMatchObject({ sd: 2, variance: 4, cv: 0.4, mad: 0.5 });
        expect(stats.sampleVar).toBeCloseTo(32 / 7, 12);
        expect(run("dispersion", { x: [1e14, 1e14 + 1, 1e14 + 2] }).sampleSd).toBe(1);
        expect(run("dispersion", { x: [0] })).toMatchObject({ variance: 0, sampleVar: null, sampleSd: null, cv: null });
    });

    it("interpolates inclusive percentiles and counts points beyond Tukey fences", () => {
        const x = [10, 1, 2, 3, 4];
        expect(run("quantiles", { x, p: 0.875 })).toEqual({
            percentile: 7,
            q1: 2,
            median: 3,
            q3: 4,
            iqr: 2,
            lower: -1,
            upper: 7,
            outliers: 1,
        });
        expect(run("quantiles", { x, p: 0 }).percentile).toBe(1);
        expect(run("quantiles", { x, p: 1 }).percentile).toBe(10);
    });

    it("supports zero weights and positive-only generalized means", () => {
        expect(run("weightedStats", { x: [2, 4, 90], weights: [1, 3, 0] })).toMatchObject({
            mean: 3.5,
            variance: 0.75,
            sumWeights: 4,
        });
        const stats = run("means", { x: [1, 4] });
        expect(stats.geometric).toBeCloseTo(2, 12);
        expect(stats.harmonic).toBeCloseTo(1.6, 12);
        expect(stats.rms).toBeCloseTo(Math.sqrt(8.5), 12);
    });

    it("computes Fisher excess and bias-corrected shape statistics", () => {
        const stats = run("shape", { x: [1, 2, 3, 4, 5] });
        expect(stats.skew).toBeCloseTo(0, 12);
        expect(stats.excess).toBeCloseTo(-1.3, 12);
        expect(stats.adjustedExcess).toBeCloseTo(-1.2, 12);
        expect(run("shape", { x: [3, 3, 3, 3] }).adjustedSkew).toBeNull();
    });

    it("assigns average ranks to ties and distinguishes sample covariance", () => {
        const stats = run("correlation", { x: [1, 2, 3, 4, 5], y: [2, 4, 5, 4, 5] });
        expect(stats.spearman).toBeCloseTo(0.7378647873726218, 12);
        expect(stats.pearson).toBeCloseTo(Math.sqrt(0.6), 12);
        expect(stats.sampleCov).toBe(1.5);
        expect(stats.cov).toBe(1.2);
        expect(run("correlation", { x: [1, 1], y: [3, 4] }).pearson).toBeNull();
    });

    it("fits OLS with an intercept and retains observed order", () => {
        const v = { x: [3, 1, 2], y: [7, 3, 5], target: 5 };
        expect(run("regression", v)).toMatchObject({ slope: 2, intercept: 1, estimate: 11, sse: 0, rmse: 0 });
        expect(getCalculator("regression").schedule!(v)!.rows[0]).toEqual([3, 7, 7, 0]);
        expect(run("regression", { ...v, x: [1, 1, 1] }).slope).toBeNull();
        expect(run("regression", { ...v, y: [2, 2, 2] }).r2).toBeNull();
    });

    it("forecasts only after a full moving window and starts smoothing at the first observation", () => {
        const v = { x: [2, 4, 8], window: 2, alpha: 0.5 };
        expect(run("smoothing", v)).toEqual({ moving: 6, level: 5.5 });
        expect(getCalculator("smoothing").schedule!(v)!.rows).toEqual([
            [2, 4, 3, 3],
            [3, 8, 6, 5.5],
        ]);
    });
});

describe("probabilities and statistical inference", () => {
    it("preserves small normal tail probabilities", () => {
        expect(normalTail(8) / 6.22096057427174e-16).toBeCloseTo(1, 11);
        expect(normalTail(-1)).toBeCloseTo(0.84134474606854, 12);
        expect(criticalValue(0.95)).toBeCloseTo(1.95996398454, 10);
        expect(run("normal", { mu: 12, value: 12, sigma: 2 })).toMatchObject({
            z: 0,
            below: 0.5,
            above: 0.5,
            twoTail: 1,
        });
    });

    it("computes inclusive discrete tails without factorial overflow", () => {
        const binomial = discrete(2, 0.5, 4);
        expect(binomial.exact).toBeCloseTo(6 / 16, 14);
        expect(binomial.above).toBeCloseTo(11 / 16, 14);
        expect(binomial.below).toBeCloseTo(11 / 16, 14);
        expect(discrete(5000, 0.5, 10000).exact).toBeCloseTo(0.00797864613938, 12);
        expect(discrete(1000, 1000).exact).toBeCloseTo(0.01261461134872, 12);
        expect(discrete(0, 0)).toMatchObject({ exact: 1, below: 1, above: 1 });
        expect(discrete(9, 1, 10)).toMatchObject({ exact: 0, below: 0, above: 1 });
    });

    it("matches two-sided Student reference values for even and odd degrees of freedom", () => {
        expect(studentP(1, 1)).toBeCloseTo(0.5, 12);
        expect(studentP(-2, 10)).toBeCloseTo(0.07338803477, 10);
        expect(criticalValue(0.95, 9)).toBeCloseTo(2.26215716285, 9);
        const v = { x: [8, 9, 10, 11, 12], mu: 9, confidence: 0.95 };
        const stats = run("student", v);
        expect(stats.pValue).toBeCloseTo(0.23019964108, 10);
        expect(stats.lower).toBeCloseTo(8.03675683852, 9);
        expect(stats.upper).toBeCloseTo(11.96324316148, 9);
        expect(run("student", { ...v, x: [1, 1] }).pValue).toBeNull();
    });

    it("uses Wilson bounds at the edges of the proportion domain", () => {
        const v = { n: 100, k: 60, confidence: 0.95 };
        expect(run("wilson", v).lower).toBeCloseTo(0.502002586791, 10);
        expect(run("wilson", { ...v, k: 0 }).lower).toBe(0);
        expect(run("wilson", { ...v, k: 100 }).upper).toBe(1);
    });

    it("applies the finite population correction before rounding up", () => {
        const v = { confidence: 0.95, margin: 0.05, p: 0.5, population: 1000 };
        expect(run("sampleSize", v)).toMatchObject({ required: 278, unlimited: 385 });
        expect(run("sampleSize", { ...v, population: 0 }).required).toBe(385);
    });
});

describe("statistics validation", () => {
    it("accepts all examples and rejects incompatible arrays and counts", () => {
        for (const c of STATISTICS) {
            const values = Object.fromEntries(c.fields.map((f) => [f.id, f.example]));
            expect(valuesFit(c, values), c.id).toBe(true);
            expect(evaluate(c, values).every((r) => r.value !== null)).toBe(true);
        }
        const w = getCalculator("weightedStats");
        expect(readInputs(w, { x: "1;2", weights: "1" }, ",").errors.weights?.code).toBe("PAIR_LENGTH");
        expect(readInputs(w, { x: "1;2", weights: "0;0" }, ",").errors.weights?.code).toBe("ZERO_WEIGHTS");
        expect(valuesFit(w, { x: [1, 2], weights: [-1, 2] })).toBe(false);
        expect(valuesFit(getCalculator("correlation"), { x: [1, 2], y: [3, 4, 5] })).toBe(false);
        expect(valuesFit(getCalculator("means"), { x: [0, 1] })).toBe(false);
        expect(valuesFit(getCalculator("smoothing"), { x: [2, 3], window: 3, alpha: 0.3 })).toBe(false);
        expect(valuesFit(getCalculator("summaryStats"), { x: Array(121).fill(1) })).toBe(false);
        const c = getCalculator("binomial");
        expect(readInputs(c, { n: "2", k: "3", p: "50" }, ".").errors.k?.bound).toBe(2);
        expect(sensitivity(c, { n: 10, k: 10, p: 0.5 }, "k", "exact", [0.2])![0]!.result).toBeNull();
    });
});
