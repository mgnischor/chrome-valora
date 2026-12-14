/*
    Valora Chrome Extension
    Copyright (C) 2026 Miguel Nischor

    File: src/core/brazil.ts
    Description: Rules of Brazilian fixed income: CDI-style accrual, regressive income tax and the savings account.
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
/**
 * Conventions used by Brazilian fixed income, simplified for planning:
 *
 * - Rates are quoted per year on a 252 business-day basis and accrue daily.
 * - An instrument "paying 110 % of the Selic" pays 110 % of the *daily* rate, not of the annual one.
 * - Income tax on most fixed income falls with the holding period (regressive table).
 * - A month is taken as 21 business days and `365 / 12` calendar days.
 *
 * Real products add custody fees, spreads and holidays that are not modelled here.
 */

/** Business days in a year, the basis of Brazilian rate quotes. */
export const BUSINESS_DAYS_PER_YEAR = 252;

/** Business days in a month, so that twelve months are exactly one quoted year. */
export const BUSINESS_DAYS_PER_MONTH = BUSINESS_DAYS_PER_YEAR / 12;

/** The Selic target above which the savings account pays a fixed 0.5 % a month (Law 12,703/2012). */
export const SAVINGS_SELIC_THRESHOLD = 0.085;

/** Monthly yield of the savings account while the Selic target is above the threshold. */
export const SAVINGS_FIXED_MONTHLY_YIELD = 0.005;

/** Share of the Selic target the savings account pays when the target is at or below the threshold. */
export const SAVINGS_SELIC_SHARE = 0.7;

/**
 * Income tax rate of a fixed-income investment under the regressive table.
 *
 * @param calendarDays - Days the money was invested.
 * @returns 22.5 % up to 180 days, 20 % up to 360, 17.5 % up to 720 and 15 % beyond.
 */
export function incomeTaxRate(calendarDays: number): number {
    if (calendarDays <= 180) return 0.225;
    if (calendarDays <= 360) return 0.2;
    if (calendarDays <= 720) return 0.175;
    return 0.15;
}

/**
 * Number of calendar days in a number of months, rounded to a whole day.
 *
 * @param months - Length of the investment in months.
 * @returns Days, using an average month of `365 / 12` days (6 months is 183 days).
 */
export function calendarDays(months: number): number {
    return Math.round((months * 365) / 12);
}

/**
 * Growth factor of an investment that pays a percentage of an annual rate, accruing daily
 * (how CDI and Selic-linked products work).
 *
 * @param annualRate - The reference rate per year, as a fraction (0.1375 is 13.75 %).
 * @param percentOfRate - The share of the rate that is paid, as a fraction (1.1 is 110 %).
 * @param months - Length of the investment in months.
 * @returns The factor by which the amount grows over the period.
 */
export function accrualFactor(annualRate: number, percentOfRate: number, months: number): number {
    const dailyRate = (1 + annualRate) ** (1 / BUSINESS_DAYS_PER_YEAR) - 1;
    return (1 + percentOfRate * dailyRate) ** (months * BUSINESS_DAYS_PER_MONTH);
}

/**
 * Growth factor of the savings account (poupança), which is exempt from income tax.
 * The Transfer Rate (TR) is assumed to be zero, as it has been for years.
 *
 * @param selicTarget - The Selic target per year, as a fraction.
 * @param months - Length of the deposit in months; the account credits interest on each monthly anniversary.
 * @returns The factor by which the deposit grows over the period.
 */
export function savingsFactor(selicTarget: number, months: number): number {
    const monthlyYield =
        selicTarget > SAVINGS_SELIC_THRESHOLD
            ? SAVINGS_FIXED_MONTHLY_YIELD
            : (1 + SAVINGS_SELIC_SHARE * selicTarget) ** (1 / 12) - 1;
    return (1 + monthlyYield) ** months;
}

/**
 * Percentage of the Selic that a taxed fixed-income product must pay to match a target growth factor after tax.
 *
 * @param selic - The Selic rate per year, as a fraction.
 * @param months - Length of the investment in months.
 * @param netFactor - The after-tax growth factor to match.
 * @returns The required percentage as a fraction (0.8 is 80 %), or `null` when undefined (no gain to match, or a zero rate).
 */
export function breakEvenPercentOfRate(selic: number, months: number, netFactor: number): number | null {
    const dailyRate = (1 + selic) ** (1 / BUSINESS_DAYS_PER_YEAR) - 1;
    if (dailyRate <= 0) return null;
    const taxRate = incomeTaxRate(calendarDays(months));
    const grossFactor = 1 + (netFactor - 1) / (1 - taxRate);
    if (grossFactor <= 0) return null;
    const required = (grossFactor ** (1 / (months * BUSINESS_DAYS_PER_MONTH)) - 1) / dailyRate;
    return Number.isFinite(required) ? required : null;
}

/** One band of a Simples Nacional annex. */
export interface SimplesBand {
    /** Highest twelve-month revenue (RBT12) of the band, in reais. */
    readonly upTo: number;
    /** Nominal rate of the band, as a fraction. */
    readonly rate: number;
    /** Amount deducted from the revenue taxed at the nominal rate, in reais. */
    readonly deduction: number;
}

/** The revenue ceiling of the Simples Nacional regime: R$ 4.8 million over twelve months. */
export const SIMPLES_REVENUE_LIMIT = 4_800_000;

/** Revenue limits of the six bands that every annex shares. */
const SIMPLES_LIMITS = [180_000, 360_000, 720_000, 1_800_000, 3_600_000, SIMPLES_REVENUE_LIMIT] as const;

/**
 * Builds the bands of an annex from its rates and deductions.
 *
 * @param rates - Nominal rate of each band, in percent.
 * @param deductions - Deduction of each band, in reais.
 * @returns The bands, in increasing order of revenue.
 */
function bands(rates: readonly number[], deductions: readonly number[]): readonly SimplesBand[] {
    return SIMPLES_LIMITS.map((upTo, index) => ({
        upTo,
        rate: (rates[index] ?? 0) / 100,
        deduction: deductions[index] ?? 0,
    }));
}

/**
 * The annexes of the Simples Nacional (Complementary Law 123/2006): I commerce, II industry, III and V services, IV
 * services with separate payroll contributions. The tables are those in force when this was written; the law is
 * amended from time to time, so a result is an estimate.
 */
export const SIMPLES_ANNEXES: Readonly<Record<number, readonly SimplesBand[]>> = {
    1: bands([4, 7.3, 9.5, 10.7, 14.3, 19], [0, 5_940, 13_860, 22_500, 87_300, 378_000]),
    2: bands([4.5, 7.8, 10, 11.2, 14.7, 30], [0, 5_940, 13_860, 22_500, 85_500, 720_000]),
    3: bands([6, 11.2, 13.5, 16, 21, 33], [0, 9_360, 17_640, 35_640, 125_640, 648_000]),
    4: bands([4.5, 9, 10.2, 14, 22, 33], [0, 8_100, 12_420, 39_780, 183_780, 828_000]),
    5: bands([15.5, 18, 19.5, 20.5, 23, 30.5], [0, 4_500, 9_900, 17_100, 62_100, 540_000]),
};

/** What the Simples Nacional charges at a level of revenue. */
export interface SimplesRate {
    /** The band that the twelve-month revenue falls in, starting at 1. */
    band: number;
    /** Nominal rate of the band, as a fraction. */
    nominalRate: number;
    /** Effective rate, as a fraction: `(RBT12 × nominal − deduction) ÷ RBT12`. */
    effectiveRate: number;
}

/**
 * The Simples Nacional rate of a company.
 *
 * @param annex - The annex, 1 to 5.
 * @param revenue12Months - Revenue of the last twelve months (RBT12), in reais.
 * @returns The band and the rates, or `null` for an unknown annex, a revenue that is not positive, or one above the
 * ceiling of the regime.
 */
export function simplesRate(annex: number, revenue12Months: number): SimplesRate | null {
    const table = SIMPLES_ANNEXES[annex];
    if (!table || !(revenue12Months > 0) || revenue12Months > SIMPLES_REVENUE_LIMIT) return null;
    const index = table.findIndex((band) => revenue12Months <= band.upTo);
    const band = table[index];
    if (!band) return null;
    return {
        band: index + 1,
        nominalRate: band.rate,
        effectiveRate: (revenue12Months * band.rate - band.deduction) / revenue12Months,
    };
}

/** Share of a month's salary set aside for the 13th salary: one twelfth. */
export const THIRTEENTH_SALARY_SHARE = 1 / 12;

/** Share of a month's salary set aside for vacation pay: one twelfth, plus the constitutional third. */
export const VACATION_SHARE = (1 / 12) * (4 / 3);

/**
 * Monthly cost of an employee under the CLT, with the 13th salary and vacation spread over the year.
 *
 * @param salary - Gross monthly salary.
 * @param benefits - Monthly benefits paid on top, which carry no charges.
 * @param chargeRates - The charges the employer pays on pay, as fractions (INSS, RAT, third parties, FGTS…).
 * @returns The monthly cost: `salary × (1 + 13th + vacation) × (1 + charges) + benefits`.
 */
export function employerMonthlyCost(salary: number, benefits: number, chargeRates: readonly number[]): number {
    const charges = chargeRates.reduce((total, rate) => total + rate, 0);
    return salary * (1 + THIRTEENTH_SALARY_SHARE + VACATION_SHARE) * (1 + charges) + benefits;
}
