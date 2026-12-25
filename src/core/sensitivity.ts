/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/core/sensitivity.ts
    Description: What-if analysis: how a result changes when one input changes.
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
import type { Calculator, FieldSpec, Values } from "./types";

/** The relative changes tried, as fractions of the input: from 20 % less to 20 % more. */
export const SENSITIVITY_STEPS: readonly number[] = [-0.2, -0.1, 0, 0.1, 0.2];

/** One line of the analysis. */
export interface SensitivityRow {
    /** The relative change of the input (−0.1 is 10 % less). */
    change: number;
    /** The input after the change, in stored units. */
    input: number;
    /** The result for that input, or `null` when it is undefined or the changed input is not accepted by the field. */
    result: number | null;
}

/**
 * Lists the inputs that can be varied: numbers, not choices or lists.
 *
 * @param calculator - The calculator.
 * @returns The fields, in the calculator's order.
 */
export function variableFields(calculator: Calculator): FieldSpec[] {
    return calculator.fields.filter((field) => field.kind !== "choice" && field.kind !== "series");
}

/**
 * Lists the results that can be tracked: numbers, not named categories.
 *
 * @param calculator - The calculator.
 * @returns The ids of the outputs, headline first.
 */
export function trackableOutputs(calculator: Calculator): string[] {
    return calculator.outputs.filter((output) => output.kind !== "category").map((output) => output.id);
}

/**
 * Recalculates a result with one input raised and lowered, keeping the others fixed.
 *
 * @param calculator - The calculator.
 * @param values - Validated inputs.
 * @param fieldId - The input to vary.
 * @param outputId - The result to follow.
 * @param steps - Relative changes to try.
 * @returns One row per step, or `null` when the input is not a number the analysis can scale: it is zero, not a number
 * field, or the calculator has no such field or output.
 */
export function sensitivity(
    calculator: Calculator,
    values: Values,
    fieldId: string,
    outputId: string,
    steps: readonly number[] = SENSITIVITY_STEPS
): SensitivityRow[] | null {
    const field = variableFields(calculator).find((candidate) => candidate.id === fieldId);
    const base = values[fieldId];
    if (!field || typeof base !== "number" || base === 0 || !calculator.outputs.some((o) => o.id === outputId))
        return null;

    return steps.map((change) => {
        // Twelve significant digits drop the floating-point noise of the multiplication (13750.000000000002).
        const scaled = Number((base * (1 + change)).toPrecision(12));
        const input = field.kind === "integer" ? Math.round(scaled) : scaled;
        if (!withinBounds(field, input)) return { change, input, result: null };
        const varied = { ...values, [fieldId]: input };
        if (calculator.validate?.(varied)) return { change, input, result: null };
        const result = calculator.calculate(varied)[outputId];
        return { change, input, result: typeof result === "number" && Number.isFinite(result) ? result : null };
    });
}
