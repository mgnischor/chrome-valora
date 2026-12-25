/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/payroll.test.ts
    Description: Tests for Brazilian payroll, tax brackets, deductions and gross pay.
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
import { employerMonthlyCost } from "../src/core/brazil";
import { readInputs } from "../src/core/inputs";
import {
    employeeInss, monthlyIrrf, overtimePay, takeHomePay, thirteenthPay, vacationPay,
} from "../src/core/payroll";

describe("CLT payroll in 2026", () => {
    it.each([
        [1621, 121.57], [2902.84, 236.93], [4354.27, 411.10], [8475.55, 988.07], [10000, 988.07],
    ])("applies the progressive ceiling to R$%s", (gross, expected) => {
        expect(employeeInss(gross).inss).toBe(expected);
    });

    it("truncates each INSS band before adding the contributions", () => {
        expect(employeeInss(6000)).toEqual({ inss: 641.5, band1: 121.57, band2: 115.36, band3: 174.17, band4: 230.4 });
    });

    it("applies simplified deductions and caps relief at tax due", () => {
        expect(monthlyIrrf(5000, 0)).toEqual({ deduction: 607.2, base: 4392.8, tax: 312.89, reduction: 312.89, irrf: 0 });
        expect(monthlyIrrf(3000, 0).reduction).toBe(0);
        expect(monthlyIrrf(5000, 2).irrf).toBe(0);
        expect(monthlyIrrf(500, 3).base).toBe(0);
    });

    it("uses gross pay for relief and legal deductions for the tax base", () => {
        expect(monthlyIrrf(6000, 1)).toEqual({ deduction: 831.09, base: 5168.91, tax: 512.72, reduction: 179.75, irrf: 332.97 });
        expect(monthlyIrrf(6000, 0).irrf).toBe(385.11);
        expect(monthlyIrrf(7350, 0).reduction).toBe(0);
        expect(monthlyIrrf(10000, 0).irrf).toBe(1569.55);
    });

    it("waives small monthly withholdings", () => {
        expect(monthlyIrrf(5025, 0).irrf).toBe(0);
        expect(monthlyIrrf(5030, 0).irrf).toBeGreaterThan(10);
    });

    it("does not charge the employee FGTS or deduct post-tax expenses from taxable pay", () => {
        expect(takeHomePay(6000, 1, 150)).toEqual({ net: 4875.53, inss: 641.5, irrf: 332.97, fgts: 480 });
    });

    it("pays annual leave once, including the extra third", () => {
        expect(vacationPay(6000, 20)).toEqual({ pay: 4000, bonus: 1333.33, gross: 5333.33 });
        expect(employerMonthlyCost(6000, 0, []) * 12).toBeCloseTo(12 * 6000 + 6000 + 2000, 8);
    });

    it("prorates the 13th salary and rounds only after calculating overtime", () => {
        expect(thirteenthPay(6000, 9).gross).toBe(4500);
        expect(thirteenthPay(6000, 0).gross).toBe(0);
        expect(overtimePay(6000, 220, 5.5, 0.5).gross).toBe(225);
    });

    it("validates localized input and rejects out-of-range months, days and rates", () => {
        const result = readInputs(getCalculator("netSalary"), { salary: "6.000,00", dependents: "1", other: "150" }, ",");
        expect(result.values?.salary).toBe(6000);
        expect(readInputs(getCalculator("thirteenth"), { salary: "1", months: "13" }, ".").values).toBeNull();
        expect(readInputs(getCalculator("vacation"), { salary: "1", days: "31" }, ".").values).toBeNull();
        expect(readInputs(getCalculator("overtime"), { salary: "1", divisor: "220", hours: "1", premium: "49" }, ".").values).toBeNull();
    });
});
