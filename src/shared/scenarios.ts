/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/scenarios.ts
    Description: Scenarios the user saves to compare the same calculator with different inputs.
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
import { getCalculator, isCalculatorId } from "../core/calculators";
import { withinBounds } from "../core/inputs";
import type { Calculator, Values } from "../core/types";

/** How many scenarios are kept for each calculator. Saving one more replaces the oldest. */
export const MAX_SCENARIOS_PER_CALCULATOR = 6;

/** The longest name of a scenario. */
export const MAX_SCENARIO_NAME = 40;

const STORAGE_KEY = "scenarios";

/** One saved scenario: the validated inputs of a calculator under a name. Values are numbers, not text, so they do not depend on a language. */
export interface Scenario {
    id: string;
    calculator: string;
    name: string;
    values: Values;
    savedAt: number;
}

/**
 * Checks that saved values are acceptable to a calculator as it is now.
 *
 * @param calculator - The calculator.
 * @param values - The saved values.
 * @returns `true` when every field has a value its specification accepts.
 */
export function valuesFit(calculator: Calculator, values: Values): boolean {
    return calculator.fields.every((field) => {
        const value = values[field.id];
        if (field.kind === "series") {
            return (
                Array.isArray(value) &&
                value.length >= (field.minItems ?? 1) &&
                value.length <= (field.maxItems ?? Infinity) &&
                value.every((entry) => typeof entry === "number" && withinBounds(field, entry))
            );
        }
        if (typeof value !== "number" || !Number.isFinite(value)) return false;
        if (field.kind === "choice") return field.choices?.includes(value) === true;
        return (field.kind !== "integer" || Number.isInteger(value)) && withinBounds(field, value);
    }) && !calculator.validate?.(values);
}

/**
 * Turns untrusted stored data into valid scenarios; anything malformed or for a calculator that no longer accepts its
 * values is dropped.
 *
 * @param raw - The stored value.
 * @returns The valid scenarios.
 */
export function sanitizeScenarios(raw: unknown): Scenario[] {
    if (!Array.isArray(raw)) return [];
    const result: Scenario[] = [];
    for (const item of raw) {
        if (typeof item !== "object" || item === null) continue;
        const { id, calculator, name, values, savedAt } = item as Record<string, unknown>;
        if (typeof id !== "string" || typeof name !== "string" || typeof savedAt !== "number") continue;
        if (!isCalculatorId(calculator) || typeof values !== "object" || values === null) continue;
        if (!valuesFit(getCalculator(calculator), values as Values)) continue;
        result.push({
            id,
            calculator,
            name: name.slice(0, MAX_SCENARIO_NAME),
            values: values as Values,
            savedAt,
        });
    }
    return result;
}

/**
 * Lists the scenarios of one calculator, oldest first.
 *
 * @param scenarios - Every saved scenario.
 * @param calculator - Calculator id.
 * @returns The scenarios of that calculator.
 */
export function scenariosOf(scenarios: readonly Scenario[], calculator: string): Scenario[] {
    return scenarios.filter((scenario) => scenario.calculator === calculator).sort((a, b) => a.savedAt - b.savedAt);
}

/**
 * Adds a scenario, dropping the calculator's oldest one when there are already {@link MAX_SCENARIOS_PER_CALCULATOR}.
 *
 * @param scenarios - Every saved scenario.
 * @param added - The new scenario.
 * @returns The new list, and whether an older scenario was replaced.
 */
export function addScenario(
    scenarios: readonly Scenario[],
    added: Scenario
): { scenarios: Scenario[]; replaced: boolean } {
    const same = scenariosOf(scenarios, added.calculator);
    const dropped = same.length >= MAX_SCENARIOS_PER_CALCULATOR ? same[0] : undefined;
    return {
        scenarios: [...scenarios.filter((scenario) => scenario !== dropped), added],
        replaced: dropped !== undefined,
    };
}

/**
 * Reads the saved scenarios.
 *
 * @returns The scenarios; empty when none exist or storage is unavailable.
 */
export async function loadScenarios(): Promise<Scenario[]> {
    try {
        return sanitizeScenarios((await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY]);
    } catch {
        return [];
    }
}

/**
 * Stores the scenarios.
 *
 * @param scenarios - Every scenario to keep.
 */
export async function saveScenarios(scenarios: readonly Scenario[]): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEY]: scenarios });
}
