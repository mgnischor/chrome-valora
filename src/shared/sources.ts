/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/sources.ts
    Description: The public data feeds of central banks that supply policy rates and US dollar quotes.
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
 * Each feed knows the URL of one public, key-less series and how to read the answer. Nothing here touches the
 * network: `market.ts` downloads the text and hands it to {@link parsePolicy} or {@link parseFx}.
 *
 * A policy feed gives the central bank's policy rate in % per year; an exchange feed gives the number of units of the
 * local currency that one US dollar buys. Wherever the central bank itself offers a key-less feed, that feed is used.
 * Policy rates of the other central banks come from the Bank for International Settlements, which republishes them,
 * and exchange rates of the other currencies from the ECB reference rates published by Frankfurter.
 */

/** One reading of a series. */
export interface Reading {
    /** Date as `YYYY-MM-DD`. */
    date: string;
    value: number;
}

/** A source of policy rates. */
export type PolicyFeed =
    | { readonly kind: "bcb" }
    | { readonly kind: "ecb" }
    | { readonly kind: "nyfed" }
    | { readonly kind: "boe" }
    | { readonly kind: "boc" }
    | { readonly kind: "nbp" }
    | { readonly kind: "bis"; readonly area: string };

/** A source of US dollar quotes. */
export type FxFeed =
    | { readonly kind: "bcb" }
    | { readonly kind: "ecb" }
    | { readonly kind: "boe" }
    | { readonly kind: "boc"; readonly currency: string }
    | { readonly kind: "nbp" }
    | { readonly kind: "cbr" }
    | { readonly kind: "nbu" }
    | { readonly kind: "tcmb" }
    | { readonly kind: "frankfurter"; readonly currency: string };

/** A feed of either kind. */
export type Feed = PolicyFeed | FxFeed;

/** How far back the daily feeds are asked to look, so a weekend or a holiday still leaves a reading. */
const LOOKBACK_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

const BCB = "https://api.bcb.gov.br";
const ECB = "https://data-api.ecb.europa.eu";
const NYFED = "https://markets.newyorkfed.org";
const BOE = "https://www.bankofengland.co.uk";
const BOC = "https://www.bankofcanada.ca";
const NBP_API = "https://api.nbp.pl";
const NBP_STATIC = "https://static.nbp.pl";
const BIS = "https://stats.bis.org";
const CBR = "https://www.cbr.ru";
const NBU = "https://bank.gov.ua";
const TCMB = "https://www.tcmb.gov.tr";
const FRANKFURTER = "https://api.frankfurter.dev";

/** The central bank (or institution) that publishes each kind of feed, as it is named in the interface. */
const BANKS: Readonly<Record<Feed["kind"], string>> = {
    bcb: "BCB",
    ecb: "ECB",
    nyfed: "NY Fed",
    boe: "BoE",
    boc: "BoC",
    nbp: "NBP",
    bis: "BIS",
    cbr: "CBR",
    nbu: "NBU",
    tcmb: "TCMB",
    frankfurter: "ECB",
};

/** Every origin the extension may contact, in the order the manifest lists them. */
export const SOURCE_ORIGINS: readonly string[] = [
    BCB,
    ECB,
    NYFED,
    BOE,
    BOC,
    NBP_API,
    NBP_STATIC,
    BIS,
    CBR,
    NBU,
    TCMB,
    FRANKFURTER,
];

/**
 * Names the institution behind a feed.
 *
 * @param feed - The feed.
 * @returns A short name such as `ECB`. Institution names are proper names and are not translated.
 */
export function feedBank(feed: Feed): string {
    return BANKS[feed.kind];
}

/**
 * Lists the origins a feed contacts.
 *
 * @param feed - The feed.
 * @param role - Whether the feed supplies a policy rate or a dollar quote; the National Bank of Poland publishes the two on different hosts.
 * @returns The origin, such as `https://api.bcb.gov.br`.
 */
export function feedOrigins(feed: Feed, role: "policy" | "fx"): readonly string[] {
    switch (feed.kind) {
        case "bcb":
            return [BCB];
        case "ecb":
            return [ECB];
        case "nyfed":
            return [NYFED];
        case "boe":
            return [BOE];
        case "boc":
            return [BOC];
        case "nbp":
            return [role === "policy" ? NBP_STATIC : NBP_API];
        case "bis":
            return [BIS];
        case "cbr":
            return [CBR];
        case "nbu":
            return [NBU];
        case "tcmb":
            return [TCMB];
        case "frankfurter":
            return [FRANKFURTER];
    }
}

/**
 * Formats a point in time as a local calendar date.
 *
 * @param time - Unix time in milliseconds.
 * @returns `YYYY-MM-DD` in the user's time zone.
 */
export function localDate(time: number): string {
    const date = new Date(time);
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Checks that three numbers are a real calendar date.
 *
 * @returns `YYYY-MM-DD`, or `null` when the date does not exist.
 */
function isoDate(year: number, month: number, day: number): string | null {
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    const pad = (value: number, width: number) => String(value).padStart(width, "0");
    return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/**
 * Converts a date written `dd/MM/yyyy` or `dd.MM.yyyy` to ISO form.
 *
 * @param text - The date.
 * @returns `YYYY-MM-DD`, or `null` when the text is not a valid calendar date.
 */
export function parseDayFirstDate(text: unknown): string | null {
    const match = typeof text === "string" ? /^(\d{2})[./](\d{2})[./](\d{4})$/.exec(text) : null;
    return match ? isoDate(Number(match[3]), Number(match[2]), Number(match[1])) : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/**
 * Converts the Bank of England's date (`17 Nov 2026`) to ISO form.
 *
 * @param text - The date.
 * @returns `YYYY-MM-DD`, or `null` when the text is not a valid calendar date.
 */
function parseBankOfEnglandDate(text: string): string | null {
    const match = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(text.trim());
    const month = match ? MONTHS.findIndex((name) => name.toLowerCase() === match[2]!.toLowerCase()) : -1;
    return match && month >= 0 ? isoDate(Number(match[3]), month + 1, Number(match[1])) : null;
}

/**
 * Reads a number the way a feed writes it, with a decimal point or a decimal comma.
 *
 * @param text - The number as text.
 * @returns The value, or `NaN` when the text is not a plain number.
 */
function plainNumber(text: unknown): number {
    if (typeof text === "number") return text;
    if (typeof text !== "string" || !/^-?\d+(?:[.,]\d+)?$/.test(text.trim())) return Number.NaN;
    return Number(text.trim().replace(",", "."));
}

/**
 * Splits CSV text into rows of fields. Quoted fields may contain commas, quotes (doubled) and line breaks.
 *
 * @param text - The CSV text.
 * @returns The rows, without empty lines.
 */
export function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = "";
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
        const char = text[i]!;
        if (quoted) {
            if (char === '"' && text[i + 1] === '"') {
                field += '"';
                i += 1;
            } else if (char === '"') {
                quoted = false;
            } else {
                field += char;
            }
        } else if (char === '"') {
            quoted = true;
        } else if (char === ",") {
            row.push(field);
            field = "";
        } else if (char === "\n" || char === "\r") {
            if (char === "\r" && text[i + 1] === "\n") i += 1;
            row.push(field);
            field = "";
            if (row.some((value) => value !== "")) rows.push(row);
            row = [];
        } else {
            field += char;
        }
    }
    row.push(field);
    if (row.some((value) => value !== "")) rows.push(row);
    return rows;
}

/**
 * Reads the newest row of a CSV table that has a date column and a value column.
 *
 * @param body - The CSV text, with a header row.
 * @param dateColumn - Name of the date column.
 * @param valueColumn - Name of the value column.
 * @param toDate - Converts the text of the date column to ISO form.
 * @returns The reading with the latest date, or `null` when no row has both a valid date and a number.
 */
function latestCsvReading(
    body: string,
    dateColumn: string,
    valueColumn: string,
    toDate: (text: string) => string | null = (text) => (/^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null)
): Reading | null {
    const [header, ...rows] = parseCsv(body);
    if (!header) return null;
    const dateIndex = header.indexOf(dateColumn);
    const valueIndex = header.indexOf(valueColumn);
    if (dateIndex < 0 || valueIndex < 0) return null;
    let best: Reading | null = null;
    for (const row of rows) {
        const date = toDate(row[dateIndex] ?? "");
        const value = plainNumber(row[valueIndex]);
        if (date !== null && Number.isFinite(value) && (best === null || date >= best.date)) best = { date, value };
    }
    return best;
}

/**
 * Formats a date the way the Bank of England's request expects it.
 *
 * @param time - Unix time in milliseconds.
 * @returns `dd/Mon/yyyy`.
 */
function boeDate(time: number): string {
    const [year, month, day] = localDate(time).split("-") as [string, string, string];
    return `${day}/${MONTHS[Number(month) - 1]}/${year}`;
}

/**
 * Formats a date the way the Central Bank of Brazil's request expects it.
 *
 * @param time - Unix time in milliseconds.
 * @returns `dd/MM/yyyy`.
 */
function sgsDate(time: number): string {
    const [year, month, day] = localDate(time).split("-") as [string, string, string];
    return `${day}/${month}/${year}`;
}

/**
 * Builds the URL of a series of the Central Bank of Brazil (SGS).
 *
 * @param code - SGS series code.
 * @param now - The current time in Unix milliseconds.
 * @returns A URL that returns `[{ "data": "dd/MM/yyyy", "valor": "..." }, ...]` for the last days, never beyond today.
 */
export function sgsUrl(code: number, now: number): string {
    const from = sgsDate(now - LOOKBACK_DAYS * DAY_MS);
    return `${BCB}/dados/serie/bcdata.sgs.${code}/dados?formato=json&dataInicial=${from}&dataFinal=${sgsDate(now)}`;
}

/**
 * Builds the URL of the latest reading of a monthly series of the Central Bank of Brazil.
 *
 * @param code - SGS series code.
 * @returns The URL.
 */
export function sgsLatestUrl(code: number): string {
    return `${BCB}/dados/serie/bcdata.sgs.${code}/dados/ultimos/1?formato=json`;
}

/**
 * Picks the most recent reading of a SGS response that is not dated in the future. The Selic series is published with
 * dates ahead of time (a target decided at a Copom meeting applies from a later date), so later dates are skipped.
 *
 * @param raw - The parsed JSON of a SGS response: `[{ "data": "dd/MM/yyyy", "valor": "13.75" }, ...]`.
 * @param today - The current date as `YYYY-MM-DD`.
 * @returns The newest reading dated `today` or earlier, or `null` when there is none.
 */
export function latestUntil(raw: unknown, today: string): Reading | null {
    if (!Array.isArray(raw)) return null;
    let best: Reading | null = null;
    for (const item of raw) {
        const entry = item as { data?: unknown; valor?: unknown } | null;
        if (typeof entry !== "object" || entry === null) continue;
        const date = parseDayFirstDate(entry.data);
        const value = plainNumber(entry.valor);
        if (date === null || !Number.isFinite(value) || date > today) continue;
        if (best === null || date > best.date) best = { date, value };
    }
    return best;
}

/**
 * Parses text as JSON.
 *
 * @param body - The text.
 * @returns The value, or `undefined` when the text is not JSON.
 */
function json(body: string): unknown {
    try {
        return JSON.parse(body);
    } catch {
        return undefined;
    }
}

/**
 * Builds the request URL of a policy feed.
 *
 * @param feed - The feed.
 * @param now - The current time in Unix milliseconds.
 * @returns The URL to download.
 */
export function policyUrl(feed: PolicyFeed, now: number): string {
    switch (feed.kind) {
        case "bcb":
            return sgsUrl(432, now);
        case "ecb":
            return `${ECB}/service/data/FM/B.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata`;
        case "nyfed":
            return `${NYFED}/api/rates/unsecured/effr/last/1.json`;
        case "boe":
            return boeSeriesUrl("IUDBEDR", now);
        case "boc":
            return `${BOC}/valet/observations/V39079/json?recent=1`;
        case "nbp":
            return `${NBP_STATIC}/dane/stopy/stopy_procentowe.xml`;
        case "bis":
            return `${BIS}/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/D.${feed.area}?lastNObservations=1&detail=dataonly&format=csv`;
    }
}

/**
 * Builds the request URL of a Bank of England series.
 *
 * @param series - Series code.
 * @param now - The current time in Unix milliseconds.
 * @returns The URL.
 */
function boeSeriesUrl(series: string, now: number): string {
    return (
        `${BOE}/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=${boeDate(now - LOOKBACK_DAYS * DAY_MS)}` +
        `&Dateto=now&SeriesCodes=${series}&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`
    );
}

/**
 * Reads the answer of a policy feed.
 *
 * @param feed - The feed that was requested.
 * @param body - The response text.
 * @param today - The current date as `YYYY-MM-DD`.
 * @returns The policy rate in % per year, or `null` when the answer holds no usable reading.
 */
export function parsePolicy(feed: PolicyFeed, body: string, today: string): Reading | null {
    switch (feed.kind) {
        case "bcb":
            return latestUntil(json(body), today);
        case "ecb":
            return latestCsvReading(body, "TIME_PERIOD", "OBS_VALUE");
        case "nyfed": {
            const rates = (json(body) as { refRates?: { effectiveDate?: unknown; percentRate?: unknown }[] } | null)
                ?.refRates;
            const first = rates?.[0];
            const date = typeof first?.effectiveDate === "string" ? first.effectiveDate : null;
            const value = plainNumber(first?.percentRate);
            return date !== null && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) ? { date, value } : null;
        }
        case "boe":
            return latestCsvReading(body, "DATE", "IUDBEDR", parseBankOfEnglandDate);
        case "boc":
            return valetReading(body, "V39079");
        case "nbp": {
            const match =
                /<pozycja\b[^>]*\bid="ref"[^>]*\boprocentowanie="([^"]+)"[^>]*\bobowiazuje_od="(\d{4}-\d{2}-\d{2})"/.exec(
                    body.replace(/\s+/g, " ")
                );
            const value = match ? plainNumber(match[1]) : Number.NaN;
            return match && Number.isFinite(value) ? { date: match[2]!, value } : null;
        }
        case "bis":
            return latestCsvReading(body, "TIME_PERIOD", "OBS_VALUE");
    }
}

/**
 * Reads the latest observation of a Bank of Canada Valet answer.
 *
 * @param body - The response text: `{ "observations": [{ "d": "2026-11-17", "<series>": { "v": "2.50" } }] }`.
 * @param series - Series code.
 * @returns The reading, or `null` when there is none.
 */
function valetReading(body: string, series: string): Reading | null {
    const observations = (json(body) as { observations?: Record<string, unknown>[] } | null)?.observations;
    const last = Array.isArray(observations) ? observations[observations.length - 1] : undefined;
    const date = typeof last?.d === "string" ? last.d : null;
    const value = plainNumber((last?.[series] as { v?: unknown } | undefined)?.v);
    return date !== null && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) ? { date, value } : null;
}

/**
 * Builds the request URL of an exchange feed.
 *
 * @param feed - The feed.
 * @param now - The current time in Unix milliseconds.
 * @returns The URL to download.
 */
export function fxUrl(feed: FxFeed, now: number): string {
    switch (feed.kind) {
        case "bcb":
            return sgsUrl(1, now);
        case "ecb":
            return `${ECB}/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=1&format=csvdata`;
        case "boe":
            return boeSeriesUrl("XUDLUSS", now);
        case "boc":
            return `${BOC}/valet/observations/FXUSD${feed.currency}/json?recent=1`;
        case "nbp":
            return `${NBP_API}/api/exchangerates/rates/a/usd/?format=json`;
        case "cbr":
            return `${CBR}/scripts/XML_daily.asp`;
        case "nbu":
            return `${NBU}/NBUStatService/v1/statdirectory/exchange?valcode=USD&json`;
        case "tcmb":
            return `${TCMB}/kurlar/today.xml`;
        case "frankfurter":
            return `${FRANKFURTER}/v1/latest?base=USD&symbols=${feed.currency}`;
    }
}

/**
 * Inverts a reading that quotes dollars per unit of the local currency.
 *
 * @param reading - The reading, or `null`.
 * @returns The reading in units of the local currency per dollar, or `null` when the value is not positive.
 */
function invert(reading: Reading | null): Reading | null {
    return reading !== null && reading.value > 0 ? { date: reading.date, value: 1 / reading.value } : null;
}

/**
 * Reads the answer of an exchange feed.
 *
 * @param feed - The feed that was requested.
 * @param body - The response text.
 * @param today - The current date as `YYYY-MM-DD`.
 * @returns How many units of the local currency one US dollar buys, or `null` when the answer holds no usable reading.
 */
export function parseFx(feed: FxFeed, body: string, today: string): Reading | null {
    switch (feed.kind) {
        case "bcb":
            return latestUntil(json(body), today);
        case "ecb":
            // The ECB quotes dollars per euro.
            return invert(latestCsvReading(body, "TIME_PERIOD", "OBS_VALUE"));
        case "boe":
            // The Bank of England quotes dollars per pound.
            return invert(latestCsvReading(body, "DATE", "XUDLUSS", parseBankOfEnglandDate));
        case "boc":
            return valetReading(body, `FXUSD${feed.currency}`);
        case "nbp": {
            const rates = (json(body) as { rates?: { effectiveDate?: unknown; mid?: unknown }[] } | null)?.rates;
            const first = rates?.[0];
            const date = typeof first?.effectiveDate === "string" ? first.effectiveDate : null;
            const value = plainNumber(first?.mid);
            return date !== null && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) ? { date, value } : null;
        }
        case "cbr": {
            const date = parseDayFirstDate(/<ValCurs\b[^>]*\bDate="([^"]+)"/.exec(body)?.[1]);
            const match = /<CharCode>USD<\/CharCode>[\s\S]*?<VunitRate>([^<]+)<\/VunitRate>/.exec(body);
            const value = match ? plainNumber(match[1]) : Number.NaN;
            return date !== null && Number.isFinite(value) ? { date, value } : null;
        }
        case "nbu": {
            const first = (json(body) as { rate?: unknown; exchangedate?: unknown }[] | null)?.[0];
            const date = parseDayFirstDate(first?.exchangedate);
            const value = plainNumber(first?.rate);
            return date !== null && Number.isFinite(value) ? { date, value } : null;
        }
        case "tcmb": {
            const date = parseDayFirstDate(/<Tarih_Date\b[^>]*\bTarih="([^"]+)"/.exec(body)?.[1]);
            const match = /<Currency\b[^>]*\bKod="USD"[\s\S]*?<ForexSelling>([^<]+)<\/ForexSelling>/.exec(body);
            const value = match ? plainNumber(match[1]) : Number.NaN;
            return date !== null && Number.isFinite(value) ? { date, value } : null;
        }
        case "frankfurter": {
            const answer = json(body) as { date?: unknown; rates?: Record<string, unknown> } | null;
            const date =
                typeof answer?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(answer.date) ? answer.date : null;
            const value = plainNumber(answer?.rates?.[feed.currency]);
            return date !== null && Number.isFinite(value) ? { date, value } : null;
        }
    }
}
