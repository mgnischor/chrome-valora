/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/csv.ts
    Description: CSV text for the tables the user can export.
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
import type { DecimalSeparator } from "../core/parse";

/** One cell: text, a number, or nothing (an undefined result). */
export type CsvCell = string | number | null;

/** The mark that makes Excel read a CSV file as UTF-8. */
export const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

/**
 * Chooses the field delimiter that spreadsheets expect in a language: a semicolon where the decimal mark is a comma,
 * because a comma could not then tell a decimal mark from a delimiter.
 *
 * @param decimal - The decimal mark of the language.
 * @returns `;` or `,`.
 */
export function csvDelimiter(decimal: DecimalSeparator): ";" | "," {
    return decimal === "," ? ";" : ",";
}

/**
 * Writes one cell.
 *
 * Integers retain their value. Fractions use 15 significant digits to suppress floating-point noise.
 * Formula-like text, including after whitespace, gets a leading apostrophe. Text with a
 * delimiter, a quote or a line break is quoted.
 *
 * @param cell - The cell's content.
 * @param delimiter - The field delimiter.
 * @param decimal - The decimal mark of the language.
 * @returns The text of the cell.
 */
export function csvCellText(cell: CsvCell, delimiter: string, decimal: DecimalSeparator): string {
    if (cell === null) return "";
    if (typeof cell === "number") {
        if (!Number.isFinite(cell)) return "";
        const value = Number.isInteger(cell) ? cell : Number(cell.toPrecision(15));
        return String(value).replace(".", decimal);
    }
    const safe = /^\s*[=+\-@\t\r\n]/.test(cell) ? `'${cell}` : cell;
    return safe.includes(delimiter) || /["\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Builds the text of a CSV file.
 *
 * @param rows - The rows, each a list of cells.
 * @param decimal - The decimal mark of the language, which also decides the delimiter.
 * @returns The text, with CRLF line breaks and a leading byte order mark.
 */
export function csvText(rows: readonly (readonly CsvCell[])[], decimal: DecimalSeparator): string {
    const delimiter = csvDelimiter(decimal);
    return (
        BYTE_ORDER_MARK +
        rows.map((row) => row.map((cell) => csvCellText(cell, delimiter, decimal)).join(delimiter)).join("\r\n") +
        "\r\n"
    );
}
