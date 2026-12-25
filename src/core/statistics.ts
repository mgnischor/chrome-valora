/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/statistics.ts
    Description: Descriptive statistics, probability distributions, inference, regression and forecasting.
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

import { criticalValue, discrete, normalTail, studentP } from "./distributions";
import { ceilStable } from "./finance";
import type { Calculator, FieldSpec, Schedule, Values } from "./types";

type Series = readonly number[];
const sample = [4, 7, 7, 8, 10, 12, 15, 30];
const series = (id: string, example: Series, minItems = 1): FieldSpec => ({
    id,
    kind: "series",
    minItems,
    maxItems: 120,
    example,
});
const data = series("x", sample);
const pair = [series("x", [1, 2, 3, 4, 5], 2), series("y", [2, 4, 5, 4, 5], 2)];
const count = (id: string, example: number, min = 0, max = 10000): FieldSpec => ({
    id,
    kind: "integer",
    min,
    max,
    example,
});
const confidence: FieldSpec = {
    id: "confidence",
    kind: "percent",
    min: 0,
    minExclusive: true,
    max: 0.9999,
    example: 0.95,
    default: 0.95,
};
const outputs = (...ids: string[]) => ids.map((id) => ({ id, kind: "statistic" as const }));
const list = (v: Values, key = "x") => v[key] as Series;
const num = (v: Values, key: string) => v[key] as number;

function define<const Id extends string>(spec: Omit<Calculator, "group"> & { id: Id }): Calculator & { id: Id } {
    return { ...spec, group: "statistics" };
}

function table(ids: string[], rows: number[][], chart: number): Schedule {
    return { columns: outputs(...ids), rows, chart };
}

function paired(v: Values) {
    return list(v).length === list(v, "y").length ? null : { field: "y", code: "PAIR_LENGTH" as const };
}

function limit(field: string, value: number, bound: number) {
    return value <= bound ? null : { field, code: "ABOVE_MAX" as const, bound };
}

// Neumaier summation preserves small observations when positive and negative values cancel.
function sum(x: Series): number {
    let total = 0;
    let correction = 0;
    for (const value of x) {
        const next = total + value;
        correction += Math.abs(total) >= Math.abs(value) ? total - next + value : value - next + total;
        total = next;
    }
    return total + correction;
}

const mean = (x: Series) => sum(x) / x.length;
const sorted = (x: Series) => [...x].sort((a, b) => a - b);
const square = (x: number) => x * x;

/** Inclusive sample quantiles, with linear interpolation (Hyndman–Fan type 7). */
function quantile(ordered: Series, p: number): number {
    const index = (ordered.length - 1) * p;
    const start = Math.floor(index);
    return ordered[start]! + (index - start) * (ordered[Math.ceil(index)]! - ordered[start]!);
}

function frequencies(x: Series) {
    const counts = new Map<number, number>();
    for (const value of sorted(x)) counts.set(value, (counts.get(value) ?? 0) + 1);
    return [...counts.entries()];
}

function centered(x: Series) {
    // Shift before centering so small spreads around large offsets are retained.
    const shifted = x.map((value) => value - x[0]!);
    const offset = mean(shifted);
    const deltas = shifted.map((value) => value - offset);
    const ss = sum(deltas.map(square));
    return { deltas, ss, average: mean(x) };
}

function ranks(x: Series) {
    const positions = new Map<number, number>();
    let previous = 0;
    for (const [value, frequency] of frequencies(x)) {
        positions.set(value, previous + (frequency + 1) / 2);
        previous += frequency;
    }
    return x.map((value) => positions.get(value)!);
}

function pairedMoments(x: Series, y: Series) {
    const a = centered(x);
    const b = centered(y);
    const cross = sum(a.deltas.map((value, i) => value * b.deltas[i]!));
    const r = a.ss && b.ss ? Math.min(1, Math.max(-1, cross / Math.sqrt(a.ss) / Math.sqrt(b.ss))) : null;
    return { a, b, cross, r };
}

function regression(v: Values) {
    const x = list(v);
    const y = list(v, "y");
    const { a, b, cross, r } = pairedMoments(x, y);
    if (a.ss === 0) return null;
    const slope = cross / a.ss;
    const intercept = b.average - slope * a.average;
    const rows = x.map((value, i) => {
        const residual = b.deltas[i]! - slope * a.deltas[i]!;
        return [value, y[i]!, y[i]! - residual, residual];
    });
    const sse = sum(rows.map((row) => square(row[3]!)));
    const estimate = b.average + slope * (num(v, "target") - a.average);
    return {
        rows,
        results: { estimate, slope, intercept, r2: r === null ? null : r * r, sse, rmse: Math.sqrt(sse / x.length) },
    };
}

function forecast(v: Values) {
    const x = list(v);
    const window = num(v, "window");
    const alpha = num(v, "alpha");
    let level = x[0]!;
    const rows: number[][] = [];
    for (const [i, value] of x.entries()) {
        level += alpha * (value - level);
        if (i + 1 >= window) rows.push([i + 1, value, mean(x.slice(i + 1 - window, i + 1)), level]);
    }
    return { rows, level, moving: rows[rows.length - 1]![2]! };
}

export const STATISTICS = [
    define({
        id: "summaryStats",
        fields: [data],
        outputs: outputs("mean", "median", "mode", "n", "sum", "min", "max", "range"),
        calculate(v) {
            const x = sorted(list(v));
            const counts = frequencies(x);
            const most = Math.max(...counts.map(([, count]) => count));
            const modes = counts.filter(([, count]) => count === most);
            const mode = most > 1 && modes.length === 1 ? modes[0]![0] : null;
            const min = x[0]!;
            const max = x[x.length - 1]!;
            return {
                mean: mean(x),
                median: quantile(x, 0.5),
                mode,
                n: x.length,
                sum: sum(x),
                min,
                max,
                range: max - min,
            };
        },
        schedule(v) {
            const x = list(v);
            let cumulative = 0;
            const rows = frequencies(x).map(([value, count]) => {
                cumulative += count;
                return [value, count, count / x.length, cumulative / x.length];
            });
            return table(["statX", "frequency", "relative", "cumulativeFrequency"], rows, 1);
        },
    }),
    define({
        id: "dispersion",
        fields: [data],
        outputs: outputs("sd", "variance", "sampleSd", "sampleVar", "cv", "mad"),
        calculate(v) {
            const x = list(v);
            const { ss, average } = centered(x);
            const variance = ss / x.length;
            const sampleVar = x.length > 1 ? ss / (x.length - 1) : null;
            const median = quantile(sorted(x), 0.5);
            const mad = quantile(sorted(x.map((value) => Math.abs(value - median))), 0.5);
            const sd = Math.sqrt(variance);
            return {
                sd,
                variance,
                sampleVar,
                sampleSd: sampleVar === null ? null : Math.sqrt(sampleVar),
                cv: average > 0 ? sd / average : null,
                mad,
            };
        },
    }),
    define({
        id: "quantiles",
        fields: [data, { id: "p", kind: "percent", min: 0, max: 1, example: 0.9, default: 0.9 }],
        outputs: outputs("percentile", "q1", "median", "q3", "iqr", "lower", "upper", "outliers"),
        calculate(v) {
            const x = sorted(list(v));
            const q1 = quantile(x, 0.25);
            const q3 = quantile(x, 0.75);
            const iqr = q3 - q1;
            const lower = q1 - 1.5 * iqr;
            const upper = q3 + 1.5 * iqr;
            return {
                percentile: quantile(x, num(v, "p")),
                q1,
                median: quantile(x, 0.5),
                q3,
                iqr,
                lower,
                upper,
                outliers: x.filter((value) => value < lower || value > upper).length,
            };
        },
    }),
    define({
        id: "weightedStats",
        fields: [series("x", [70, 80, 95]), { ...series("weights", [2, 3, 5]), min: 0 }],
        outputs: outputs("mean", "sumWeights", "variance", "sd"),
        validate(v) {
            const weights = list(v, "weights");
            if (weights.length !== list(v).length) return { field: "weights", code: "PAIR_LENGTH" };
            return weights.some((w) => w > 0) ? null : { field: "weights", code: "ZERO_WEIGHTS" };
        },
        calculate(v) {
            const x = list(v);
            const w = list(v, "weights");
            const sumWeights = sum(w);
            const offset = x[w.findIndex((weight) => weight > 0)]!;
            const shifted = x.map((value) => value - offset);
            const center = sum(shifted.map((value, i) => value * w[i]!)) / sumWeights;
            const average = offset + center;
            const variance = sum(shifted.map((value, i) => square(value - center) * w[i]!)) / sumWeights;
            return { mean: average, sumWeights, variance, sd: Math.sqrt(variance) };
        },
    }),
    define({
        id: "means",
        fields: [{ ...data, min: 0, minExclusive: true }],
        outputs: outputs("geometric", "harmonic", "rms", "mean"),
        calculate(v) {
            const x = list(v);
            const min = Math.min(...x);
            return {
                geometric: Math.exp(mean(x.map(Math.log))),
                harmonic: min / mean(x.map((value) => min / value)),
                rms: Math.sqrt(mean(x.map(square))),
                mean: mean(x),
            };
        },
    }),
    define({
        id: "shape",
        fields: [series("x", sample, 4)],
        outputs: outputs("skew", "excess", "adjustedSkew", "adjustedExcess"),
        calculate(v) {
            const x = list(v);
            const n = x.length;
            const { deltas, ss } = centered(x);
            if (!ss) return { skew: null, excess: null, adjustedSkew: null, adjustedExcess: null };
            const z = deltas.map((d) => d / Math.sqrt(ss / n));
            const skew = mean(z.map((d) => d ** 3));
            const excess = mean(z.map((d) => d ** 4)) - 3;
            return {
                skew,
                excess,
                adjustedSkew: (Math.sqrt(n * (n - 1)) * skew) / (n - 2),
                adjustedExcess: ((n - 1) * ((n + 1) * excess + 6)) / ((n - 2) * (n - 3)),
            };
        },
    }),
    define({
        id: "correlation",
        fields: pair,
        validate: paired,
        outputs: outputs("pearson", "spearman", "cov", "sampleCov", "r2"),
        calculate(v) {
            const x = list(v);
            const y = list(v, "y");
            const { cross, r } = pairedMoments(x, y);
            const spearman = pairedMoments(ranks(x), ranks(y)).r;
            return {
                pearson: r,
                spearman,
                cov: cross / x.length,
                sampleCov: cross / (x.length - 1),
                r2: r === null ? null : r * r,
            };
        },
    }),
    define({
        id: "regression",
        fields: [...pair, { id: "target", kind: "number", example: 6, default: 0 }],
        validate: paired,
        outputs: outputs("estimate", "slope", "intercept", "r2", "sse", "rmse"),
        calculate(v) {
            return (
                regression(v)?.results ?? {
                    estimate: null,
                    slope: null,
                    intercept: null,
                    r2: null,
                    sse: null,
                    rmse: null,
                }
            );
        },
        schedule(v) {
            const fit = regression(v);
            return fit ? table(["statX", "statY", "fitted", "residual"], fit.rows, 3) : null;
        },
    }),
    define({
        id: "normal",
        fields: [
            { id: "value", kind: "number", example: 115 },
            { id: "mu", kind: "number", example: 100, default: 0 },
            { id: "sigma", kind: "number", example: 15, default: 1, min: 0, minExclusive: true },
        ],
        outputs: outputs("z", "below", "above", "twoTail", "density"),
        calculate(v) {
            const sigma = num(v, "sigma");
            const z = (num(v, "value") - num(v, "mu")) / sigma;
            return {
                z,
                below: normalTail(-z),
                above: normalTail(z),
                twoTail: 2 * normalTail(Math.abs(z)),
                density: Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI)),
            };
        },
    }),
    define({
        id: "binomial",
        fields: [count("n", 20, 1), { id: "p", kind: "percent", min: 0, max: 1, example: 0.3 }, count("k", 5)],
        validate: (v) => limit("k", num(v, "k"), num(v, "n")),
        outputs: outputs("exact", "below", "above", "mean", "variance", "sd"),
        calculate: (v) => discrete(num(v, "k"), num(v, "p"), num(v, "n")),
    }),
    define({
        id: "poisson",
        fields: [{ id: "lambda", kind: "number", min: 0, max: 10000, example: 4.5 }, count("k", 3)],
        outputs: outputs("exact", "below", "above", "mean", "variance", "sd"),
        calculate: (v) => discrete(num(v, "k"), num(v, "lambda")),
    }),
    define({
        id: "student",
        fields: [series("x", [8, 9, 10, 11, 12], 2), { id: "mu", kind: "number", default: 0, example: 9 }, confidence],
        outputs: outputs("mean", "se", "lower", "upper", "t", "df", "pValue", "critical"),
        calculate(v) {
            const x = list(v);
            const df = x.length - 1;
            const { average, ss } = centered(x);
            const se = Math.sqrt(ss / df / x.length);
            const critical = criticalValue(num(v, "confidence"), df);
            const t = se > 0 ? (average - num(v, "mu")) / se : null;
            return {
                mean: average,
                se,
                lower: se ? average - critical * se : null,
                upper: se ? average + critical * se : null,
                t,
                df,
                pValue: t === null ? null : studentP(t, df),
                critical,
            };
        },
    }),
    define({
        id: "wilson",
        fields: [count("n", 100, 1, 1e9), count("k", 60, 0, 1e9), confidence],
        validate: (v) => limit("k", num(v, "k"), num(v, "n")),
        outputs: outputs("proportion", "lower", "upper", "critical"),
        calculate(v) {
            const n = num(v, "n");
            const p = num(v, "k") / n;
            const z = criticalValue(num(v, "confidence"));
            const center = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
            const half = (z * Math.sqrt(n * p * (1 - p) + (z * z) / 4)) / (n + z * z);
            return {
                proportion: p,
                lower: p === 0 ? 0 : center - half,
                upper: p === 1 ? 1 : center + half,
                critical: z,
            };
        },
    }),
    define({
        id: "sampleSize",
        fields: [
            confidence,
            { id: "margin", kind: "percent", min: 0.000001, max: 1, example: 0.05, default: 0.05 },
            { id: "p", kind: "percent", min: 0.000001, max: 0.999999, example: 0.5, default: 0.5 },
            { ...count("population", 1000, 0, 1e9), default: 0 },
        ],
        outputs: outputs("required", "unlimited", "critical"),
        calculate(v) {
            const p = num(v, "p");
            const population = num(v, "population");
            const z = criticalValue(num(v, "confidence"));
            const n = square(z / num(v, "margin")) * p * (1 - p);
            const adjusted = population > 0 ? n / (1 + (n - 1) / population) : n;
            return { required: Math.max(1, ceilStable(adjusted)), unlimited: Math.max(1, ceilStable(n)), critical: z };
        },
    }),
    define({
        id: "smoothing",
        fields: [
            series("x", [10, 12, 13, 11, 15, 17], 2),
            { ...count("window", 3, 1, 120), default: 3 },
            { id: "alpha", kind: "percent", min: 0, max: 1, default: 0.3, example: 0.3 },
        ],
        validate: (v) => limit("window", num(v, "window"), list(v).length),
        outputs: outputs("moving", "level"),
        calculate(v) {
            const { moving, level } = forecast(v);
            return { moving, level };
        },
        schedule: (v) => table(["period", "statX", "moving", "level"], forecast(v).rows, 3),
    }),
] as const;
