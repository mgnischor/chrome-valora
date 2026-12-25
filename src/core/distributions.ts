/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/distributions.ts
    Description: Probability tails, confidence quantiles and discrete distributions for the statistics group.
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

/** Standard normal upper tail. Compute small probabilities directly rather than by subtraction. */
export function normalTail(z: number): number {
    if (z < 0) return 1 - normalTail(-z);
    const density = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    if (z <= 2) {
        // Integral from 0 to z, expanded after factoring out the density at z.
        let term = z;
        let sum = term;
        for (let k = 1; k <= 40; k++) {
            term *= (z * z) / (2 * k + 1);
            sum += term;
        }
        return 0.5 - density * sum;
    }
    // Laplace continued fraction for the normal Mills ratio.
    let tail = 0;
    for (let k = 120; k > 0; k--) tail = k / (z + tail);
    return density / (z + tail);
}

/** Two-sided Student probability for integer degrees of freedom (1–119). */
export function studentP(t: number, df: number): number {
    const square = t * t;
    const x = df / (df + square);
    const y = square / (df + square);
    if (x === 0) return 0;
    // P(|T| >= |t|) = I_x(df/2, 1/2). Start at df = 1 or 2.
    let a = df % 2 === 1 ? 0.5 : 1;
    let beta = a === 0.5 ? Math.PI : 2;
    let probability = a === 0.5 ? 1 - (2 * Math.atan(Math.abs(t) / Math.sqrt(df))) / Math.PI : 1 - Math.sqrt(y);
    while (a < df / 2) {
        if (x > 0.95) probability -= (x ** a * Math.sqrt(y)) / (a * beta);
        beta *= a / (a + 0.5);
        a++;
    }
    if (x > 0.95) return probability;

    // Integrate the series of (1-u)^(-1/2) on [0,x]. Positive terms avoid
    // cancellation in the tails, and x <= 0.95 bounds the convergence time.
    let term = 1 / a;
    let sum = term;
    for (let i = 1; i <= 800; i++) {
        term *= (((x * (i - 0.5)) / i) * (a + i - 1)) / (a + i);
        sum += term;
        if (term <= sum * Number.EPSILON) break;
    }
    return (x ** a * sum) / beta;
}

/** Positive critical value for a central interval. Confidence is a fraction, up to 0.9999. */
export function criticalValue(confidence: number, df?: number): number {
    const tail = (z: number) => (df === undefined ? 2 * normalTail(z) : studentP(z, df));
    let low = 0;
    let high = 1;
    while (high < 16384 && tail(high) > 1 - confidence) high *= 2;
    for (let k = 0; k < 60; k++) {
        const mid = (low + high) / 2;
        if (tail(mid) > 1 - confidence) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

/**
 * Start at a mode with weight 1, then walk outwards using adjacent mass ratios.
 * Avoids factorial overflow and loss of small tails. With no n, use Poisson.
 */
export function discrete(k: number, parameter: number, n?: number) {
    const mean = n === undefined ? parameter : n * parameter;
    const variance = n === undefined ? mean : mean * (1 - parameter);
    if (variance === 0) {
        return { exact: Number(k === mean), below: Number(k >= mean), above: Number(k <= mean), mean, variance, sd: 0 };
    }
    const mode = n === undefined ? Math.floor(mean) : Math.min(n, Math.floor((n + 1) * parameter));
    let total = 0;
    let exact = 0;
    let below = 0;
    let above = 0;
    function add(index: number, mass: number) {
        total += mass;
        if (index === k) exact = mass;
        if (index <= k) below += mass;
        if (index >= k) above += mass;
    }
    add(mode, 1);
    let mass = 1;
    for (let i = mode; i > 0 && mass > 0; i--) {
        mass *= n === undefined ? i / parameter : (i * (1 - parameter)) / ((n - i + 1) * parameter);
        add(i - 1, mass);
    }
    mass = 1;
    // For Poisson, once i > 2λ the remaining terms shrink by at least half each step.
    const limit = n ?? Math.ceil(2 * parameter) + 1100;
    for (let i = mode; i < limit && mass > 0; i++) {
        mass *= n === undefined ? parameter / (i + 1) : ((n - i) * parameter) / ((i + 1) * (1 - parameter));
        add(i + 1, mass);
    }
    return {
        exact: exact / total,
        below: below / total,
        above: above / total,
        mean,
        variance,
        sd: Math.sqrt(variance),
    };
}
