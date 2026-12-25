/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: e2e/stub.js
    Description: A stand-in for the parts of `chrome.*` that the popup uses, for the browser tests.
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
/*
 * Query parameters choose the scenario: `lang` is the browser's UI language and `deny=1` makes the browser refuse
 * every optional permission. `window.__chrome` records what the popup asked for, so tests can check it.
 */
(() => {
    const params = new URLSearchParams(location.search);
    const log = { requested: [], removed: [], stored: {} };
    const granted = new Set();

    /** A storage area that keeps its data in memory, like `chrome.storage.session`. */
    const area = (name) => {
        const data = name === "sync" && params.has("last") ? { settings: { lastCalculator: params.get("last") } } : {};
        log.stored[name] = data;
        return {
            get: async (key) => (typeof key === "string" ? { [key]: data[key] } : { ...data }),
            set: async (items) => {
                Object.assign(data, JSON.parse(JSON.stringify(items)));
            },
            remove: async (key) => {
                delete data[key];
            },
        };
    };

    window.__chrome = log;
    window.chrome = {
        runtime: { getManifest: () => ({ version: "1.2.3" }) },
        i18n: { getUILanguage: () => params.get("lang") || "en-US", getMessage: () => "" },
        storage: { sync: area("sync"), session: area("session"), local: area("local") },
        permissions: {
            contains: async (request) => (request.origins ?? []).every((origin) => granted.has(origin)),
            request: async (request) => {
                log.requested.push(...(request.origins ?? []));
                if (params.get("deny") === "1") return false;
                for (const origin of request.origins ?? []) granted.add(origin);
                return true;
            },
            getAll: async () => ({ origins: [...granted] }),
            remove: async (request) => {
                log.removed.push(...(request.origins ?? []));
                for (const origin of request.origins ?? []) granted.delete(origin);
                return true;
            },
        },
    };
})();
