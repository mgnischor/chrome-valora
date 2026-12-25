/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/payroll.ts
    Description: Brazilian CLT payroll, employee contributions and monthly income tax for 2026.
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

// Brazil, ordinary monthly payroll, one CLT employment. Sources and assumptions
// are listed in README.pt-BR.md. Bracket limits and tax amounts are in cents.
const INSS_2026 = [
    [162_100, 75],
    [290_284, 90],
    [435_427, 120],
    [847_555, 140],
] as const;

const IRRF_2026 = [
    [242_880, 0, 0],
    [282_665, 75, 18_216],
    [375_105, 150, 39_416],
    [466_468, 225, 67_549],
    [Infinity, 275, 90_873],
] as const;

function cents(reais: number): number {
    return Math.round((reais + Number.EPSILON * reais) * 100);
}

/** eSocial truncates each progressive band separately to whole cents. */
function contribution(gross: number) {
    let lower = 0;
    const bands = INSS_2026.map(([upper, perThousand]) => {
        const taxable = Math.max(0, Math.min(gross, upper) - lower);
        lower = upper;
        return Math.floor((taxable * perThousand) / 1000);
    });
    return { bands, total: bands.reduce((sum, value) => sum + value, 0) };
}

export function employeeInss(salary: number) {
    const { bands, total } = contribution(cents(salary));
    return {
        inss: total / 100,
        band1: bands[0] / 100,
        band2: bands[1] / 100,
        band3: bands[2] / 100,
        band4: bands[3] / 100,
    };
}

function monthlyRelief(gross: number): number {
    if (gross <= 500_000) return 31_289;
    if (gross > 735_000) return 0;
    // R$978.62 − 0.133145 × gross pay, rounded once to cents.
    return Math.round((97_862 * 1_000_000 - 133_145 * gross) / 1_000_000);
}

/** Tax reduction depends on taxable gross pay, not the base after deductions. */
function withholding(gross: number, inss: number, dependents: number) {
    const deduction = Math.min(gross, Math.max(60_720, inss + dependents * 18_959));
    const base = gross - deduction;
    const [, perThousand, offset] = IRRF_2026.find(([limit]) => base <= limit)!;
    const tax = Math.max(0, Math.round((base * perThousand) / 1000) - offset);
    const reduction = Math.min(tax, monthlyRelief(gross));
    const due = tax - reduction;
    // Art. 67 of Lei 9.430/1996 applies to income subject to annual adjustment.
    return { deduction, base, tax, reduction, withheld: due <= 1000 ? 0 : due };
}

export function monthlyIrrf(salary: number, dependents: number) {
    const gross = cents(salary);
    const { withheld, deduction, base, tax, reduction } = withholding(gross, contribution(gross).total, dependents);
    return {
        irrf: withheld / 100,
        deduction: deduction / 100,
        base: base / 100,
        tax: tax / 100,
        reduction: reduction / 100,
    };
}

export function takeHomePay(salary: number, dependents: number, other: number) {
    const gross = cents(salary);
    const { total } = contribution(gross);
    const { withheld } = withholding(gross, total, dependents);
    return {
        net: (gross - total - withheld - cents(other)) / 100,
        inss: total / 100,
        irrf: withheld / 100,
        fgts: Math.round(gross * 8 / 100) / 100,
    };
}

export function vacationPay(salary: number, days: number) {
    const pay = Math.round(cents(salary) * days / 30);
    const bonus = Math.round(pay / 3);
    return { gross: (pay + bonus) / 100, pay: pay / 100, bonus: bonus / 100 };
}

export function thirteenthPay(salary: number, months: number) {
    return { gross: Math.round(cents(salary) * months / 12) / 100 };
}

export function overtimePay(salary: number, divisor: number, hours: number, premium: number) {
    const hourly = cents(salary) / divisor;
    const extra = hourly * (1 + premium);
    return { gross: Math.round(extra * hours) / 100, hourly: hourly / 100, extra: extra / 100 };
}
