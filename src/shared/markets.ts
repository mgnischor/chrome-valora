/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/markets.ts
    Description: The markets whose policy rate and US dollar quote the extension can download, one per currency.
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
import type { MarketSource } from "../core/types";
import { feedBank, feedOrigins, type FxFeed, type PolicyFeed } from "./sources";

/** A market: a currency together with where its central bank's policy rate and dollar quote can be read. */
export interface Market {
    /** ISO 3166 region code of the country, or `EU` for the euro area. */
    readonly id: string;
    /** ISO 4217 code of the local currency. */
    readonly currency: string;
    /** Where the policy rate comes from; `null` when no public feed exists, and the user types it. */
    readonly policy: PolicyFeed | null;
    /** Where the dollar quote comes from; `null` for the dollar itself and for currencies without a public feed. */
    readonly fx: FxFeed | null;
}

/** The market of Brazil, which also supplies the figures of the Brazilian calculators whatever currency is chosen. */
export const BRAZIL = "BR";

/** The ECB reference rates, published by Frankfurter, for a currency that has no feed from its own central bank. */
const reference = (currency: string): FxFeed => ({ kind: "frankfurter", currency });

/**
 * Every market, in the order of the currency list. Policy rates come from the central bank's own feed where it has a
 * public one, and otherwise from the Bank for International Settlements (`bis`).
 */
export const MARKETS: readonly Market[] = [
    { id: "US", currency: "USD", policy: { kind: "nyfed" }, fx: null },
    { id: "EU", currency: "EUR", policy: { kind: "ecb" }, fx: { kind: "ecb" } },
    { id: "GB", currency: "GBP", policy: { kind: "boe" }, fx: { kind: "boe" } },
    { id: BRAZIL, currency: "BRL", policy: { kind: "bcb" }, fx: { kind: "bcb" } },
    { id: "JP", currency: "JPY", policy: { kind: "bis", area: "JP" }, fx: reference("JPY") },
    { id: "CA", currency: "CAD", policy: { kind: "boc" }, fx: { kind: "boc", currency: "CAD" } },
    { id: "AU", currency: "AUD", policy: { kind: "bis", area: "AU" }, fx: reference("AUD") },
    { id: "CH", currency: "CHF", policy: { kind: "bis", area: "CH" }, fx: reference("CHF") },
    { id: "MX", currency: "MXN", policy: { kind: "bis", area: "MX" }, fx: reference("MXN") },
    { id: "CL", currency: "CLP", policy: { kind: "bis", area: "CL" }, fx: null },
    { id: "CO", currency: "COP", policy: { kind: "bis", area: "CO" }, fx: null },
    { id: "IN", currency: "INR", policy: { kind: "bis", area: "IN" }, fx: reference("INR") },
    { id: "CN", currency: "CNY", policy: { kind: "bis", area: "CN" }, fx: reference("CNY") },
    { id: "PL", currency: "PLN", policy: { kind: "nbp" }, fx: { kind: "nbp" } },
    { id: "RU", currency: "RUB", policy: { kind: "bis", area: "RU" }, fx: { kind: "cbr" } },
    { id: "TR", currency: "TRY", policy: { kind: "bis", area: "TR" }, fx: { kind: "tcmb" } },
    { id: "UA", currency: "UAH", policy: null, fx: { kind: "nbu" } },
    { id: "KR", currency: "KRW", policy: { kind: "bis", area: "KR" }, fx: reference("KRW") },
    { id: "ID", currency: "IDR", policy: null, fx: reference("IDR") },
    { id: "SA", currency: "SAR", policy: { kind: "bis", area: "SA" }, fx: null },
    { id: "HK", currency: "HKD", policy: { kind: "bis", area: "HK" }, fx: reference("HKD") },
];

/**
 * Finds the market of a currency.
 *
 * @param currency - ISO 4217 code, or `"none"`.
 * @returns The market, or `undefined` when no central bank feed is known for the currency.
 */
export function marketForCurrency(currency: string): Market | undefined {
    return MARKETS.find((market) => market.currency === currency);
}

/**
 * Finds a market by its id.
 *
 * @param id - Region code such as `BR`, or `EU`.
 * @returns The market, or `undefined`.
 */
export function marketById(id: string): Market | undefined {
    return MARKETS.find((market) => market.id === id);
}

/**
 * Lists the origins a market contacts.
 *
 * @param market - The market.
 * @returns The distinct origins of its feeds.
 */
export function marketOrigins(market: Market): readonly string[] {
    const origins = [
        ...(market.policy ? feedOrigins(market.policy, "policy") : []),
        ...(market.fx ? feedOrigins(market.fx, "fx") : []),
    ];
    return [...new Set(origins)];
}

/**
 * Names the institutions that supply a market's figures.
 *
 * @param market - The market.
 * @returns Their short names, such as `BIS, CBR`.
 */
export function marketBanks(market: Market): string {
    const feeds = [market.policy, market.fx].filter((feed) => feed !== null);
    return [...new Set(feeds.map(feedBank))].join(", ");
}

/**
 * Lists every origin of every market.
 *
 * @returns The origins, without repeats.
 */
export function allMarketOrigins(): readonly string[] {
    return [...new Set(MARKETS.flatMap(marketOrigins))];
}

/**
 * Tells whether a market has a feed for a kind of figure.
 *
 * @param market - The market.
 * @param source - The figure a field asks for.
 * @returns `true` when the market can download it.
 */
export function marketProvides(market: Market, source: MarketSource): boolean {
    switch (source) {
        case "selic":
        case "policyRate":
            return market.policy !== null;
        case "usdBrl":
        case "usdRate":
            return market.fx !== null;
        case "cdi":
        case "ipca":
            return market.id === BRAZIL;
    }
}
