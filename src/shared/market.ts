/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/market.ts
    Description: Optional download of a central bank's policy rate and the US dollar quote.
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
 * The only code in the extension that talks to the network, and only when the user turns on "live rates" and grants
 * the optional host permission of the market they use. Each market contacts only its own central bank feeds (see
 * `sources.ts`); the Brazilian calculators contact the Central Bank of Brazil whatever currency is chosen.
 *
 * Nothing about the user is sent: each request is a plain GET of a public URL, without cookies.
 */
import type { MarketSource } from "../core/types";
import { BRAZIL, allMarketOrigins, marketForCurrency, marketOrigins, type Market } from "./markets";
import {
    fxUrl,
    latestUntil,
    localDate,
    parseFx,
    parsePolicy,
    policyUrl,
    sgsLatestUrl,
    sgsUrl,
    type Reading,
} from "./sources";

export { localDate };
export type { Reading };

/** How long downloaded rates are used before they are fetched again. */
export const MARKET_TTL_MS = 15 * 60 * 1000;

/** Give up on a request after this long. */
export const MARKET_TIMEOUT_MS = 8000;

const STORAGE_KEY = "marketRates";

/** The figures of one market. A figure is `null` when the market has no feed for it or the feed did not answer. */
export interface MarketRates {
    /** Id of the market, such as `BR` or `EU`. */
    market: string;
    /** The central bank's policy rate per year, as a fraction (0.1375 is 13.75 %). */
    policy: Reading | null;
    /** Units of the local currency that one US dollar buys. */
    usd: Reading | null;
    /** Brazil only: the CDI rate per year, as a fraction. */
    cdi: Reading | null;
    /** Brazil only: the IPCA inflation of the last twelve months, as a fraction. */
    ipca: Reading | null;
    /** Unix time in milliseconds when the figures were downloaded. */
    fetchedAt: number;
}

/** Why the rates could not be obtained. */
export type MarketErrorCode = "NETWORK" | "BAD_RESPONSE";

/** Thrown by {@link fetchMarketRates}. */
export class MarketError extends Error {
    constructor(
        readonly code: MarketErrorCode,
        message: string
    ) {
        super(message);
        this.name = "MarketError";
    }
}

/**
 * Downloads one feed.
 *
 * @param url - The feed's URL.
 * @param fetcher - The `fetch` function; replaced in tests.
 * @returns The response text.
 * @throws MarketError when the request fails or times out.
 */
async function getText(url: string, fetcher: typeof fetch): Promise<string> {
    try {
        const response = await fetcher(url, {
            signal: AbortSignal.timeout(MARKET_TIMEOUT_MS),
            credentials: "omit",
            cache: "no-store",
        });
        if (!response.ok) throw new MarketError("BAD_RESPONSE", `HTTP ${response.status}`);
        return await response.text();
    } catch (error) {
        if (error instanceof MarketError) throw error;
        throw new MarketError("NETWORK", error instanceof Error ? error.message : "Request failed");
    }
}

/** Plausible ranges, used to reject a feed that answers with something that is not the figure asked for. */
const MIN_POLICY = -0.05;
const MAX_POLICY = 3;
const MAX_QUOTE = 10_000_000;
const MIN_INFLATION = -0.5;
const MAX_INFLATION = 20;

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * Checks a stored or downloaded reading.
 *
 * @param raw - The value to check.
 * @param min - Smallest plausible value (inclusive).
 * @param max - Largest plausible value (inclusive).
 * @param minExclusive - Whether `min` itself is rejected.
 * @returns The reading, or `null` when it is missing or implausible.
 */
function sanitizeReading(raw: unknown, min: number, max: number, minExclusive = false): Reading | null {
    if (typeof raw !== "object" || raw === null) return null;
    const { date, value } = raw as { date?: unknown; value?: unknown };
    if (!isDate(date) || typeof value !== "number" || !Number.isFinite(value)) return null;
    if (value > max || (minExclusive ? value <= min : value < min)) return null;
    return { date, value };
}

/**
 * Turns untrusted data (a response or stored data) into valid rates.
 *
 * @param raw - The value to check.
 * @returns The rates, or `null` when the value is malformed or has no usable figure at all. A figure that is missing or
 * implausible becomes `null` while the rest is kept.
 */
export function sanitizeRates(raw: unknown): MarketRates | null {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const input = raw as Record<string, unknown>;
    if (typeof input.market !== "string" || typeof input.fetchedAt !== "number" || !Number.isFinite(input.fetchedAt)) {
        return null;
    }
    const rates: MarketRates = {
        market: input.market,
        policy: sanitizeReading(input.policy, MIN_POLICY, MAX_POLICY),
        usd: sanitizeReading(input.usd, 0, MAX_QUOTE, true),
        cdi: sanitizeReading(input.cdi, MIN_POLICY, MAX_POLICY),
        ipca: sanitizeReading(input.ipca, MIN_INFLATION, MAX_INFLATION),
        fetchedAt: input.fetchedAt,
    };
    return rates.policy || rates.usd || rates.cdi || rates.ipca ? rates : null;
}

/**
 * Downloads one figure, ignoring a feed that fails so that the others are still used.
 *
 * @param request - Downloads and parses the figure.
 * @returns The reading and no error, or no reading and the error.
 */
async function attempt(
    request: () => Promise<Reading | null>
): Promise<{ reading: Reading | null; error?: MarketError }> {
    try {
        const reading = await request();
        return reading === null
            ? { reading, error: new MarketError("BAD_RESPONSE", "No recent reading") }
            : { reading };
    } catch (error) {
        return { reading: null, error: error instanceof MarketError ? error : new MarketError("NETWORK", "Failed") };
    }
}

/**
 * Downloads the figures of a market: its policy rate and the dollar quote, and for Brazil also the CDI and the IPCA.
 *
 * @param market - The market.
 * @param fetcher - The `fetch` function; replaced in tests.
 * @param now - The current time in Unix milliseconds.
 * @returns The figures that could be read. A feed that fails leaves its figure `null`.
 * @throws MarketError when the market has no feed, or no feed answered with a plausible reading.
 */
export async function fetchMarketRates(
    market: Market,
    fetcher: typeof fetch = fetch,
    now: number = Date.now()
): Promise<MarketRates> {
    const today = localDate(now);
    const policyFeed = market.policy;
    const fxFeed = market.fx;
    const brazil = market.id === BRAZIL;
    const [policy, usd, cdi, ipca] = await Promise.all([
        attempt(async () =>
            policyFeed ? parsePolicy(policyFeed, await getText(policyUrl(policyFeed, now), fetcher), today) : null
        ),
        attempt(async () => (fxFeed ? parseFx(fxFeed, await getText(fxUrl(fxFeed, now), fetcher), today) : null)),
        attempt(async () => (brazil ? percentSeries(await getText(sgsUrl(4389, now), fetcher), today) : null)),
        attempt(async () => (brazil ? percentSeries(await getText(sgsLatestUrl(13522), fetcher), today) : null)),
    ]);

    const asFraction = (reading: Reading | null): Reading | null =>
        reading === null ? null : { date: reading.date, value: reading.value / 100 };
    const rates = sanitizeRates({
        market: market.id,
        policy: policyFeed ? asFraction(policy.reading) : null,
        usd: fxFeed ? usd.reading : null,
        cdi: brazil ? asFraction(cdi.reading) : null,
        ipca: brazil ? asFraction(ipca.reading) : null,
        fetchedAt: now,
    });
    if (rates) return rates;
    const errors = [policy, usd, cdi, ipca].flatMap((outcome) => (outcome.error ? [outcome.error] : []));
    throw errors.find((error) => error.code === "NETWORK") ?? errors[0] ?? new MarketError("BAD_RESPONSE", "No feed");
}

/**
 * Reads a SGS answer given as text.
 *
 * @param body - The response text.
 * @param today - The current date as `YYYY-MM-DD`.
 * @returns The newest reading dated today or earlier, in percent, or `null`.
 */
function percentSeries(body: string, today: string): Reading | null {
    try {
        return latestUntil(JSON.parse(body), today);
    } catch {
        return null;
    }
}

/**
 * Tells whether downloaded rates are recent enough to use without fetching again.
 *
 * @param rates - The rates.
 * @param now - The current time in Unix milliseconds.
 * @returns `true` when they were downloaded less than {@link MARKET_TTL_MS} ago.
 */
export function isFresh(rates: MarketRates, now: number = Date.now()): boolean {
    return now - rates.fetchedAt >= 0 && now - rates.fetchedAt < MARKET_TTL_MS;
}

/**
 * Reads the rates of every market from the last downloads.
 *
 * @returns The stored rates by market id; empty when none exist or storage is unavailable.
 */
export async function loadRates(): Promise<Record<string, MarketRates>> {
    try {
        const stored = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY] as unknown;
        if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return {};
        const result: Record<string, MarketRates> = {};
        for (const [id, raw] of Object.entries(stored)) {
            const rates = sanitizeRates(raw);
            if (rates !== null && rates.market === id) result[id] = rates;
        }
        return result;
    } catch {
        return {};
    }
}

/**
 * Stores the rates of one market so they are available when the popup opens offline.
 *
 * @param rates - The rates to keep.
 */
export async function saveRates(rates: MarketRates): Promise<void> {
    const all = await loadRates();
    await chrome.storage.local.set({ [STORAGE_KEY]: { ...all, [rates.market]: rates } });
}

/** Deletes every stored rate. */
export async function clearRates(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEY);
}

/**
 * Names the optional host permission that a market needs.
 *
 * @param market - The market.
 * @returns The permission to request: every origin the market contacts.
 */
export function marketPermissions(market: Market): chrome.permissions.Permissions {
    return { origins: marketOrigins(market).map((origin) => `${origin}/*`) };
}

/**
 * Checks whether the host permission of a market is currently granted.
 *
 * @param market - The market.
 * @returns `true` when the extension may contact the market's feeds.
 */
export async function hasMarketPermission(market: Market): Promise<boolean> {
    try {
        return await chrome.permissions.contains(marketPermissions(market));
    } catch {
        return false;
    }
}

/** Gives up every host permission the extension was granted, for every market. */
export async function revokeMarketPermissions(): Promise<void> {
    const ours = new Set(allMarketOrigins().map((origin) => `${origin}/*`));
    try {
        const granted = (await chrome.permissions.getAll()).origins ?? [];
        const origins = granted.filter((origin) => ours.has(origin));
        if (origins.length > 0) await chrome.permissions.remove({ origins });
    } catch {
        // Nothing to give up, or the browser refused; the user can revoke the permission in chrome://extensions.
    }
}

/**
 * Finds the market that supplies the figure of a field.
 *
 * @param source - The kind of figure a field can be filled with.
 * @param currency - The currency chosen in the settings.
 * @returns The Brazilian market for the figures of the Brazilian calculators, otherwise the market of the currency, or
 * `undefined` when the currency has no market.
 */
export function sourceMarket(source: MarketSource, currency: string): Market | undefined {
    return source === "policyRate" || source === "usdRate" ? marketForCurrency(currency) : marketForCurrency("BRL");
}

/**
 * Reads the figure a field asks for.
 *
 * @param rates - The rates of the field's market.
 * @param source - The kind of figure.
 * @returns The reading, or `null` when the market does not provide it.
 */
export function sourceReading(rates: MarketRates, source: MarketSource): Reading | null {
    switch (source) {
        case "selic":
        case "policyRate":
            return rates.policy;
        case "usdBrl":
        case "usdRate":
            return rates.usd;
        case "cdi":
            return rates.cdi;
        case "ipca":
            return rates.ipca;
    }
}
