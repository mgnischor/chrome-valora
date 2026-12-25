/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/schedules.ts
    Description: Period-by-period tables behind the results of the loan, depreciation, investment and savings calculators.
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
import { depreciationInYear } from "./accounting";
import { futureValue, loanPayment } from "./finance";
import type { Schedule } from "./types";

/** The longest table that is produced. Longer loans and lives are still calculated, just not spelled out. */
export const MAX_SCHEDULE_ROWS = 720;

// Work backwards from the remaining payments. Forward subtraction can leave
// the principal unchanged for hundreds of months at high rates.
function remainingBalance(payment: number, rate: number, remaining: number): number {
    if (remaining === 0) return 0;
    if (rate === 0) return payment * remaining;
    return payment * (-Math.expm1(-remaining * Math.log1p(rate)) / rate);
}

/**
 * Wraps rows into a table after checking that they are all finite.
 *
 * @param columns - The columns.
 * @param rows - The rows.
 * @param chart - Index of the column to draw.
 * @returns The table, or `null` when there are no rows, too many, or a value that is not a number.
 */
function table(columns: Schedule["columns"], rows: number[][], chart: number): Schedule | null {
    if (rows.length === 0 || rows.length > MAX_SCHEDULE_ROWS) return null;
    return rows.every((row) => row.every(Number.isFinite)) ? { columns, rows, chart } : null;
}

/**
 * The payments of a loan with equal installments (Price table): what each payment pays in interest and in principal,
 * and what is still owed afterwards.
 *
 * @param principal - Amount borrowed.
 * @param rate - Interest rate per month.
 * @param months - Number of payments.
 * @returns The table, one row per month.
 */
export function loanSchedule(principal: number, rate: number, months: number): Schedule | null {
    const payment = loanPayment(principal, rate, months);
    if (payment === null || months > MAX_SCHEDULE_ROWS) return null;
    const rows: number[][] = [];
    let balance = principal;
    for (let period = 1; period <= months; period += 1) {
        const interest = balance * rate;
        const repaid = payment - interest;
        balance = remainingBalance(payment, rate, months - period);
        rows.push([period, payment, interest, repaid, balance]);
    }
    return table(
        [
            { id: "period", kind: "number" },
            { id: "payment", kind: "currency" },
            { id: "interest", kind: "currency" },
            { id: "principal", kind: "currency" },
            { id: "balance", kind: "currency" },
        ],
        rows,
        4
    );
}

/**
 * The payments of a loan under the Price table and under SAC, side by side.
 *
 * @param principal - Amount borrowed.
 * @param rate - Interest rate per month.
 * @param months - Number of payments.
 * @returns The table, one row per month.
 */
export function amortizationSchedule(principal: number, rate: number, months: number): Schedule | null {
    const payment = loanPayment(principal, rate, months);
    if (payment === null || months > MAX_SCHEDULE_ROWS) return null;
    const rows: number[][] = [];
    let sacBalance = principal;
    const repaid = principal / months;
    for (let period = 1; period <= months; period += 1) {
        const sacPayment = repaid + sacBalance * rate;
        const priceBalance = remainingBalance(payment, rate, months - period);
        sacBalance = period === months ? 0 : sacBalance - repaid;
        rows.push([period, payment, priceBalance, sacPayment, sacBalance]);
    }
    return table(
        [
            { id: "period", kind: "number" },
            { id: "pricePayment", kind: "currency" },
            { id: "priceBalance", kind: "currency" },
            { id: "sacPayment", kind: "currency" },
            { id: "sacBalance", kind: "currency" },
        ],
        rows,
        4
    );
}

/**
 * The depreciation of an asset in every year of its life.
 *
 * @param method - One of the `DEPRECIATION_*` constants.
 * @param cost - What the asset cost.
 * @param salvage - What it is expected to be worth at the end of its life.
 * @param life - Useful life in whole years.
 * @returns The table, one row per year.
 */
export function depreciationRows(method: number, cost: number, salvage: number, life: number): Schedule | null {
    const rows: number[][] = [];
    let accumulated = 0;
    for (let year = 1; year <= life && year <= MAX_SCHEDULE_ROWS; year += 1) {
        const charge = depreciationInYear(method, cost, salvage, life, year);
        accumulated += charge;
        rows.push([year, charge, accumulated, cost - accumulated]);
    }
    return table(
        [
            { id: "year", kind: "number" },
            { id: "charge", kind: "currency" },
            { id: "accumulated", kind: "currency" },
            { id: "bookValue", kind: "currency" },
        ],
        rows,
        3
    );
}

/**
 * The cash flows of an investment with their present values and the running totals, including the initial outlay as
 * period 0.
 *
 * @param rate - Discount rate per period.
 * @param initialInvestment - The outlay at period 0.
 * @param cashFlows - The flows of periods 1, 2, 3, ….
 * @returns The table, one row per period; the last two columns show when the investment pays itself back.
 */
export function investmentSchedule(
    rate: number,
    initialInvestment: number,
    cashFlows: readonly number[]
): Schedule | null {
    const rows: number[][] = [[0, -initialInvestment, -initialInvestment, -initialInvestment, -initialInvestment]];
    let cumulative = -initialInvestment;
    let cumulativePresent = -initialInvestment;
    for (const [index, flow] of cashFlows.entries()) {
        const period = index + 1;
        const present = flow / (1 + rate) ** period;
        cumulative += flow;
        cumulativePresent += present;
        rows.push([period, flow, present, cumulative, cumulativePresent]);
    }
    return table(
        [
            { id: "period", kind: "number" },
            { id: "cashFlow", kind: "currency" },
            { id: "presentValue", kind: "currency" },
            { id: "cumulative", kind: "currency" },
            { id: "cumulativePresent", kind: "currency" },
        ],
        rows,
        4
    );
}

/**
 * The growth of a deposit with regular contributions, year by year.
 *
 * @param initial - The starting amount.
 * @param contribution - The amount added every period.
 * @param annualRate - Interest rate per year.
 * @param years - Length in years; the last row is at exactly this length.
 * @param frequency - Contributions (and compounding periods) per year.
 * @returns The table, one row per year; the balance, the total deposited and the interest earned so far.
 */
export function futureValueSchedule(
    initial: number,
    contribution: number,
    annualRate: number,
    years: number,
    frequency: number
): Schedule | null {
    const rows: number[][] = [];
    const lastYear = Math.ceil(years);
    for (let year = 1; year <= lastYear && year <= MAX_SCHEDULE_ROWS; year += 1) {
        const elapsed = Math.min(year, years);
        const periods = elapsed * frequency;
        const balance = futureValue(initial, annualRate / frequency, periods, contribution);
        if (balance === null) return null;
        const deposited = initial + contribution * periods;
        rows.push([elapsed, deposited, balance - deposited, balance]);
    }
    return table(
        [
            { id: "year", kind: "number" },
            { id: "deposited", kind: "currency" },
            { id: "interestEarned", kind: "currency" },
            { id: "balance", kind: "currency" },
        ],
        rows,
        3
    );
}
