/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/popup/details.ts
    Description: The details view of the popup: schedule table and chart, what-if analysis and saved scenarios.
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
import { evaluate } from "../core/inputs";
import type { DecimalSeparator } from "../core/parse";
import { sensitivity, trackableOutputs, variableFields } from "../core/sensitivity";
import type { Calculator, FieldSpec, OutputSpec, Result, Schedule, ScheduleKind, Values } from "../core/types";
import { csvCellText, csvDelimiter, csvText, type CsvCell } from "../shared/csv";
import { formatValue, numberFormat, type FormatOptions } from "../shared/format";
import { t } from "../shared/i18n";
import { calculatorNameKey, categoryKey, choiceKey, fieldKey, outputKey, scheduleColumnKey } from "../shared/labels";
import {
    MAX_SCENARIO_NAME,
    MAX_SCENARIOS_PER_CALCULATOR,
    addScenario,
    loadScenarios,
    saveScenarios,
    scenariosOf,
    valuesFit,
    type Scenario,
} from "../shared/scenarios";

/** The tabs of the details view. */
export type DetailsTab = "schedule" | "sensitivity" | "scenarios";

/** What the details view needs from the popup. */
export interface DetailsHost {
    /** The calculator on screen. */
    calculator(): Calculator;
    /** The validated inputs on screen, or `null` while the form is incomplete or invalid. */
    values(): Values | null;
    /** The results on screen, or `null`. */
    results(): Result[] | null;
    /** How to display numbers. */
    options(): FormatOptions;
    /** The decimal mark of the active language. */
    decimal(): DecimalSeparator;
    /** Shows a value like the results card does: undefined flag, rating colour and legend. */
    showValue(node: HTMLElement, result: Result): void;
    /** Puts saved inputs into the form. */
    loadValues(values: Values): void;
    /** Shows or hides the details view in place of the calculator. */
    setView(visible: boolean): void;
    /** Writes to the status line. */
    status(text: string, isError?: boolean): void;
}

/** The controls the view drives. */
export interface Details {
    /** Opens the view on a tab; without one, the first tab that has something to show. */
    open(tab?: DetailsTab): void;
    /** Returns to the calculator. */
    close(): void;
    /** Redraws the tab on screen after the inputs, the language or the settings changed. */
    refresh(): void;
    /** Resolves when the saved scenarios have been read from storage. */
    readonly ready: Promise<void>;
}

/**
 * Finds an element by id.
 *
 * @param id - Value of the element's `id` attribute.
 * @returns The element.
 * @throws Error when the page has no element with that id.
 */
function el<T extends HTMLElement | SVGElement>(id: string): T {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing element #${id}`);
    return node as unknown as T;
}

/**
 * Creates a table cell.
 *
 * @param tag - `th` or `td`.
 * @param text - Its text.
 * @param scope - The `scope` of a header cell.
 * @returns The cell.
 */
function cell(tag: "th" | "td", text: string, scope?: "col" | "row"): HTMLTableCellElement {
    const node = document.createElement(tag);
    node.textContent = text;
    if (scope) node.scope = scope;
    return node;
}

/**
 * Creates a table row.
 *
 * @param cells - The cells.
 * @returns The row.
 */
function row(...cells: HTMLTableCellElement[]): HTMLTableRowElement {
    const node = document.createElement("tr");
    node.append(...cells);
    return node;
}

/**
 * Formats a number of a schedule.
 *
 * @param value - The value.
 * @param kind - How the column is displayed.
 * @param options - How to display numbers.
 * @returns The text.
 */
function scheduleText(value: number, kind: ScheduleKind, options: FormatOptions): string {
    return formatValue(value, kind, options);
}

const SVG = "http://www.w3.org/2000/svg";

/**
 * Draws a line chart of a column of numbers.
 *
 * @param svg - The chart element.
 * @param ys - The values, in order.
 * @param label - The accessible name of the chart.
 */
function drawChart(svg: SVGSVGElement, ys: readonly number[], label: string): void {
    const width = 300;
    const height = 64;
    const pad = 3;
    svg.setAttribute("aria-label", label);
    const low = Math.min(0, ...ys);
    const high = Math.max(0, ...ys);
    const span = high - low || 1;
    const x = (index: number) => pad + (ys.length < 2 ? 0 : (index / (ys.length - 1)) * (width - 2 * pad));
    const y = (value: number) => height - pad - ((value - low) / span) * (height - 2 * pad);

    const zero = document.createElementNS(SVG, "line");
    zero.setAttribute("class", "chart-zero");
    zero.setAttribute("x1", String(pad));
    zero.setAttribute("x2", String(width - pad));
    zero.setAttribute("y1", String(y(0)));
    zero.setAttribute("y2", String(y(0)));

    const points = ys.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`);
    const area = document.createElementNS(SVG, "polygon");
    area.setAttribute("class", "chart-area");
    area.setAttribute(
        "points",
        [`${x(0).toFixed(1)},${y(0).toFixed(1)}`, ...points, `${x(ys.length - 1).toFixed(1)},${y(0).toFixed(1)}`].join(
            " "
        )
    );
    const line = document.createElementNS(SVG, "polyline");
    line.setAttribute("class", "chart-line");
    line.setAttribute("points", points.join(" "));
    svg.replaceChildren(zero, area, line);
}

/**
 * Starts a download of a CSV file.
 *
 * @param filename - Name of the file.
 * @param text - Its content.
 */
function download(filename: string, text: string): void {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Connects the details view of the page to the popup.
 *
 * @param host - What the view needs from the popup.
 * @returns The controls of the view.
 */
export function createDetails(host: DetailsHost): Details {
    const ui = {
        title: el<HTMLElement>("details-title"),
        back: el<HTMLButtonElement>("details-back"),
        empty: el<HTMLElement>("details-empty"),
        tabs: {
            schedule: el<HTMLButtonElement>("tab-schedule"),
            sensitivity: el<HTMLButtonElement>("tab-sensitivity"),
            scenarios: el<HTMLButtonElement>("tab-scenarios"),
        },
        panels: {
            schedule: el<HTMLElement>("panel-schedule"),
            sensitivity: el<HTMLElement>("panel-sensitivity"),
            scenarios: el<HTMLElement>("panel-scenarios"),
        },
        scheduleTable: el<HTMLTableElement>("schedule-table"),
        scheduleChart: el<SVGSVGElement>("schedule-chart"),
        scheduleCsv: el<HTMLButtonElement>("schedule-csv"),
        sensField: el<HTMLSelectElement>("sens-field"),
        sensOutput: el<HTMLSelectElement>("sens-output"),
        sensTable: el<HTMLTableElement>("sens-table"),
        sensNote: el<HTMLElement>("sens-note"),
        scenarioName: el<HTMLInputElement>("scenario-name"),
        scenarioSave: el<HTMLButtonElement>("scenario-save"),
        scenarioEmpty: el<HTMLElement>("scenario-empty"),
        scenarioTable: el<HTMLTableElement>("scenario-table"),
        scenarioCsv: el<HTMLButtonElement>("scenario-csv"),
    };

    let tab: DetailsTab = "scenarios";
    let scenarios: Scenario[] = [];

    const order: readonly DetailsTab[] = ["schedule", "sensitivity", "scenarios"];

    /** The schedule of the calculator on screen, or `null` when it has none for these inputs. */
    function currentSchedule(): Schedule | null {
        const values = host.values();
        return values === null ? null : (host.calculator().schedule?.(values) ?? null);
    }

    /** Shows the tabs that apply, selects one, and shows its panel. */
    function showTab(): void {
        const calculator = host.calculator();
        const hasSchedule = calculator.schedule !== undefined;
        ui.tabs.schedule.textContent = t(calculator.group === "statistics" ? "statTable" : "tabSchedule");
        ui.tabs.schedule.hidden = !hasSchedule;
        ui.tabs.sensitivity.hidden = variableFields(calculator).length === 0;
        if (tab === "schedule" && !hasSchedule) tab = "sensitivity";
        if (tab === "sensitivity" && ui.tabs.sensitivity.hidden) tab = "scenarios";
        for (const name of order) {
            const selected = name === tab;
            ui.tabs[name].setAttribute("aria-selected", String(selected));
            ui.tabs[name].tabIndex = selected ? 0 : -1;
            ui.panels[name].hidden = !selected || host.values() === null;
        }
        ui.empty.hidden = host.values() !== null;
    }

    /** Draws the schedule table and its chart. */
    function renderSchedule(): void {
        const schedule = currentSchedule();
        const options = host.options();
        ui.scheduleTable.replaceChildren();
        ui.scheduleChart.replaceChildren();
        ui.scheduleCsv.disabled = schedule === null;
        if (schedule === null) {
            const body = document.createElement("tbody");
            body.append(row(cell("td", t("resultUndefined"))));
            ui.scheduleTable.append(body);
            return;
        }
        const head = document.createElement("thead");
        head.append(row(...schedule.columns.map((column) => cell("th", t(scheduleColumnKey(column.id)), "col"))));
        const body = document.createElement("tbody");
        for (const values of schedule.rows) {
            body.append(
                row(
                    ...values.map((value, index) =>
                        cell("td", scheduleText(value, schedule.columns[index]!.kind, options))
                    )
                )
            );
        }
        ui.scheduleTable.replaceChildren(head, body);
        const chartColumn = schedule.columns[schedule.chart]!;
        drawChart(
            ui.scheduleChart,
            schedule.rows.map((values) => values[schedule.chart]!),
            t(scheduleColumnKey(chartColumn.id))
        );
    }

    /**
     * Fills a select with options, keeping the chosen one when it still exists.
     *
     * @param select - The select.
     * @param items - Value and text of each option.
     */
    function fillSelect(select: HTMLSelectElement, items: readonly (readonly [string, string])[]): void {
        const previous = select.value;
        select.replaceChildren(
            ...items.map(([value, text]) => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = text;
                return option;
            })
        );
        select.value = items.some(([value]) => value === previous) ? previous : (items[0]?.[0] ?? "");
    }

    /**
     * Formats the input a what-if row uses.
     *
     * @param field - The varied field.
     * @param value - The input after the change.
     * @returns The text, with the field's currency or percent sign.
     */
    function inputText(field: FieldSpec, value: number): string {
        const options = host.options();
        if (host.calculator().group === "statistics" && field.kind !== "percent") {
            return formatValue(value, "statistic", options);
        }
        if (field.kind === "currency") return formatValue(value, "currency", options, field.currency);
        if (field.kind === "percent") return formatValue(value, "percent", options);
        return formatValue(value, "number", options);
    }

    /**
     * Formats a result of the what-if table.
     *
     * @param output - The tracked output.
     * @param value - The result, or `null` when undefined.
     * @returns The text.
     */
    function outputText(output: OutputSpec, value: number | null): string {
        return value === null ? t("resultUndefined") : formatValue(value, output.kind, host.options(), output.currency);
    }

    /** Draws the what-if table. */
    function renderSensitivity(): void {
        const calculator = host.calculator();
        const values = host.values();
        const fields = variableFields(calculator);
        fillSelect(
            ui.sensField,
            fields.map((field) => [field.id, t(fieldKey(calculator.id, field.id))])
        );
        fillSelect(
            ui.sensOutput,
            trackableOutputs(calculator).map((id) => [id, t(outputKey(calculator.id, id))])
        );
        ui.sensTable.replaceChildren();
        ui.sensNote.hidden = true;
        if (values === null) return;

        const rows = sensitivity(calculator, values, ui.sensField.value, ui.sensOutput.value);
        if (rows === null) {
            ui.sensNote.hidden = false;
            return;
        }
        const field = fields.find((candidate) => candidate.id === ui.sensField.value)!;
        const output = calculator.outputs.find((candidate) => candidate.id === ui.sensOutput.value)!;
        const percent = numberFormat(host.options().locale, {
            style: "percent",
            maximumFractionDigits: 0,
            signDisplay: "exceptZero",
        });
        const head = document.createElement("thead");
        head.append(
            row(
                cell("th", t("sensChange"), "col"),
                cell("th", t("sensInput"), "col"),
                cell("th", t("sensResult"), "col")
            )
        );
        const body = document.createElement("tbody");
        for (const line of rows) {
            const tr = row(
                cell("th", percent.format(line.change), "row"),
                cell("td", inputText(field, line.input)),
                cell("td", outputText(output, line.result))
            );
            if (line.change === 0) tr.className = "base";
            body.append(tr);
        }
        ui.sensTable.replaceChildren(head, body);
    }

    /** Builds one column of the scenario table: the inputs and the results of a set of values. */
    function scenarioResults(values: Values): Result[] {
        return evaluate(host.calculator(), values);
    }

    /** The saved scenarios of the calculator on screen that still fit it. */
    function savedHere(): Scenario[] {
        const calculator = host.calculator();
        return scenariosOf(scenarios, calculator.id).filter((scenario) => valuesFit(calculator, scenario.values));
    }

    /**
     * Formats an input of a scenario.
     *
     * @param field - The field.
     * @param value - Its value.
     * @returns The text.
     */
    function scenarioInputText(field: FieldSpec, value: number | readonly number[] | undefined): string {
        if (value === undefined) return "";
        if (typeof value !== "number") return value.map((entry) => inputText(field, entry)).join("; ");
        if (field.kind === "choice") return t(choiceKey(host.calculator().id, field.id, value));
        return inputText(field, value);
    }

    /** Draws the scenario table: the current inputs and every saved scenario side by side. */
    function renderScenarios(): void {
        const calculator = host.calculator();
        const saved = savedHere();
        const current = host.values();
        ui.scenarioSave.disabled = current === null;
        ui.scenarioEmpty.hidden = saved.length > 0;
        ui.scenarioCsv.disabled = current === null && saved.length === 0;
        ui.scenarioTable.replaceChildren();
        if (saved.length === 0 && current === null) return;

        const columns: { name: string; values: Values | null; scenario?: Scenario }[] = [
            { name: t("scenarioCurrent"), values: current },
            ...saved.map((scenario) => ({ name: scenario.name, values: scenario.values, scenario })),
        ];

        const header = row(cell("th", "", "col"));
        for (const column of columns) {
            const th = cell("th", column.name, "col");
            if (column.scenario) {
                const scenario = column.scenario;
                const load = document.createElement("button");
                load.type = "button";
                load.textContent = t("scenarioLoad");
                load.addEventListener("click", () => {
                    host.loadValues(scenario.values);
                    host.setView(false);
                });
                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = t("scenarioDelete");
                remove.addEventListener("click", () => void removeScenario(scenario));
                const actions = document.createElement("div");
                actions.className = "scenario-actions";
                actions.append(load, remove);
                th.append(actions);
            }
            header.append(th);
        }
        const head = document.createElement("thead");
        head.append(header);

        const body = document.createElement("tbody");
        for (const field of calculator.fields) {
            body.append(
                row(
                    cell("th", t(fieldKey(calculator.id, field.id)), "row"),
                    ...columns.map((column) =>
                        cell("td", column.values ? scenarioInputText(field, column.values[field.id]) : "")
                    )
                )
            );
        }
        const results = columns.map((column) => (column.values ? scenarioResults(column.values) : null));
        for (const [index, output] of calculator.outputs.entries()) {
            const tr = row(cell("th", t(outputKey(calculator.id, output.id)), "row"));
            tr.className = "result-row";
            for (const outcome of results) {
                const td = document.createElement("td");
                const result = outcome?.[index];
                if (result) host.showValue(td, result);
                tr.append(td);
            }
            body.append(tr);
        }
        ui.scenarioTable.replaceChildren(head, body);
    }

    /** Redraws the panel of the tab on screen. */
    function render(): void {
        const calculator = host.calculator();
        ui.title.textContent = t(calculatorNameKey(calculator.id));
        showTab();
        if (host.values() === null && tab !== "scenarios") return;
        if (tab === "schedule") renderSchedule();
        else if (tab === "sensitivity") renderSensitivity();
        else renderScenarios();
        // The scenarios tab shows the saved scenarios even while the form is incomplete.
        if (tab === "scenarios") {
            ui.panels.scenarios.hidden = false;
            ui.empty.hidden = true;
        }
    }

    /**
     * Deletes a scenario.
     *
     * @param scenario - The scenario to delete.
     */
    async function removeScenario(scenario: Scenario): Promise<void> {
        scenarios = scenarios.filter((candidate) => candidate.id !== scenario.id);
        await saveScenarios(scenarios).catch(() => host.status(t("statusSaveFailed"), true));
        renderScenarios();
    }

    /** Saves the inputs on screen as a scenario. */
    async function saveCurrent(): Promise<void> {
        const values = host.values();
        if (values === null) return;
        const calculator = host.calculator();
        const typed = ui.scenarioName.value.trim().slice(0, MAX_SCENARIO_NAME);
        const name = typed === "" ? t("scenarioDefaultName", String(savedHere().length + 1)) : typed;
        const { scenarios: next, replaced } = addScenario(scenarios, {
            id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            calculator: calculator.id,
            name,
            values,
            savedAt: Date.now(),
        });
        scenarios = next;
        ui.scenarioName.value = "";
        try {
            await saveScenarios(scenarios);
            host.status(
                replaced ? t("scenarioReplaced", String(MAX_SCENARIOS_PER_CALCULATOR)) : t("statusScenarioSaved")
            );
        } catch {
            host.status(t("statusSaveFailed"), true);
        }
        renderScenarios();
    }

    /**
     * Exports a table as a CSV file.
     *
     * @param kind - Which part of the file name says what is in it.
     * @param rows - The rows.
     */
    function exportCsv(kind: string, rows: readonly (readonly CsvCell[])[]): void {
        download(`${host.calculator().id}-${kind}.csv`, csvText(rows, host.decimal()));
        host.status(t("statusCsvSaved"));
    }

    /** Exports the schedule. */
    function exportSchedule(): void {
        const schedule = currentSchedule();
        if (schedule === null) return;
        exportCsv("schedule", [
            schedule.columns.map((column) => t(scheduleColumnKey(column.id))),
            ...schedule.rows.map((values) => [...values]),
        ]);
    }

    /** Exports the current inputs and results with every saved scenario. */
    function exportScenarios(): void {
        const calculator = host.calculator();
        const current = host.values();
        const columns: { name: string; values: Values }[] = [
            ...(current ? [{ name: t("scenarioCurrent"), values: current }] : []),
            ...savedHere().map((scenario) => ({ name: scenario.name, values: scenario.values })),
        ];
        if (columns.length === 0) return;
        const decimal = host.decimal();
        const delimiter = csvDelimiter(decimal);
        const lines: CsvCell[][] = [["", ...columns.map((column) => column.name)]];
        for (const field of calculator.fields) {
            lines.push([
                t(fieldKey(calculator.id, field.id)),
                ...columns.map((column) => {
                    const value = column.values[field.id];
                    if (value === undefined) return null;
                    if (typeof value !== "number") {
                        // Each entry keeps the locale's decimal mark; csvText would see one text cell, not the numbers.
                        return value.map((entry) => csvCellText(entry, delimiter, decimal)).join("; ");
                    }
                    if (field.kind === "choice") return t(choiceKey(calculator.id, field.id, value));
                    return field.kind === "percent" ? value * 100 : value;
                }),
            ]);
        }
        const results = columns.map((column) => scenarioResults(column.values));
        for (const [index, output] of calculator.outputs.entries()) {
            lines.push([
                t(outputKey(calculator.id, output.id)),
                ...results.map((outcome) => {
                    const result = outcome[index];
                    return result && result.kind === "category" && result.value !== null
                        ? t(categoryKey(calculator.id, result.id, result.value))
                        : (result?.value ?? null);
                }),
            ]);
        }
        exportCsv("scenarios", lines);
    }

    /**
     * Selects a tab.
     *
     * @param name - The tab.
     */
    function selectTab(name: DetailsTab): void {
        tab = name;
        render();
    }

    for (const name of order) ui.tabs[name].addEventListener("click", () => selectTab(name));
    ui.back.addEventListener("click", () => host.setView(false));
    ui.sensField.addEventListener("change", renderSensitivity);
    ui.sensOutput.addEventListener("change", renderSensitivity);
    ui.scenarioSave.addEventListener("click", () => void saveCurrent());
    ui.scenarioName.addEventListener("keydown", (event) => {
        if (event.key === "Enter") void saveCurrent();
    });
    ui.scheduleCsv.addEventListener("click", exportSchedule);
    ui.scenarioCsv.addEventListener("click", exportScenarios);
    ui.scenarioName.maxLength = MAX_SCENARIO_NAME;

    const ready = loadScenarios().then((loaded) => {
        scenarios = loaded;
    });

    return {
        open(requested) {
            tab = requested ?? (host.calculator().schedule !== undefined ? "schedule" : "scenarios");
            host.setView(true);
            render();
        },
        close() {
            host.setView(false);
        },
        refresh: render,
        ready,
    };
}
