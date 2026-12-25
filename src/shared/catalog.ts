/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: src/shared/catalog.ts
    Description: The translations, loaded one language at a time.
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
import en_US from "../locales/en_US.json";
import type { LocaleCode } from "./locales";

/** One message of a `<code>.json` file, in the format of Chrome's `messages.json`. */
export interface MessageEntry {
    message: string;
    description?: string;
    placeholders?: Record<string, { content: string; example?: string }>;
}

/** The messages of one language, keyed by message name. */
export type Messages = Record<keyof typeof en_US, MessageEntry>;

/** The default language. It is part of the main bundle because every other language falls back to it. */
export const DEFAULT_MESSAGES: Messages = en_US;

/**
 * Narrows a loaded translation file to {@link Messages}. Typing every file this way makes the compiler reject a
 * language that lacks a message the default language has.
 *
 * @param module - The module the dynamic import resolved to.
 * @returns The messages.
 */
const messages = (module: { default: Messages }): Messages => module.default;

/**
 * Loads the translations of every language except the default. Each language is its own file, fetched only when the
 * language is used, so opening the popup reads one language instead of thirty-one. The build strips the translator
 * notes (`description`, placeholder `example`) from the files.
 */
export const LOADERS: Record<Exclude<LocaleCode, "en_US">, () => Promise<Messages>> = {
    zh_CN: () => import("../locales/zh_CN.json").then(messages),
    zh_TW: () => import("../locales/zh_TW.json").then(messages),
    es: () => import("../locales/es.json").then(messages),
    hi: () => import("../locales/hi.json").then(messages),
    bn: () => import("../locales/bn.json").then(messages),
    pt_BR: () => import("../locales/pt_BR.json").then(messages),
    ru: () => import("../locales/ru.json").then(messages),
    ja: () => import("../locales/ja.json").then(messages),
    pa: () => import("../locales/pa.json").then(messages),
    mr: () => import("../locales/mr.json").then(messages),
    te: () => import("../locales/te.json").then(messages),
    tr: () => import("../locales/tr.json").then(messages),
    ko: () => import("../locales/ko.json").then(messages),
    fr: () => import("../locales/fr.json").then(messages),
    de: () => import("../locales/de.json").then(messages),
    vi: () => import("../locales/vi.json").then(messages),
    ta: () => import("../locales/ta.json").then(messages),
    ur: () => import("../locales/ur.json").then(messages),
    jv: () => import("../locales/jv.json").then(messages),
    it: () => import("../locales/it.json").then(messages),
    ar: () => import("../locales/ar.json").then(messages),
    gu: () => import("../locales/gu.json").then(messages),
    fa: () => import("../locales/fa.json").then(messages),
    bho: () => import("../locales/bho.json").then(messages),
    ha: () => import("../locales/ha.json").then(messages),
    kn: () => import("../locales/kn.json").then(messages),
    id: () => import("../locales/id.json").then(messages),
    pl: () => import("../locales/pl.json").then(messages),
    ml: () => import("../locales/ml.json").then(messages),
    uk: () => import("../locales/uk.json").then(messages),
};
