/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: e2e/serve.mjs
    Description: Serves the built extension (`dist/`) to the browser tests, with a stand-in for the `chrome.*` APIs.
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
 * A browser cannot run an extension popup as a plain page, because `chrome.storage`, `chrome.i18n` and
 * `chrome.permissions` do not exist there. This server hands out the real files of `dist/` and puts a small
 * stand-in for those APIs (`e2e/stub.js`) in front of the popup's script, so the tests exercise the code that ships.
 */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const port = Number(process.env.PORT ?? 4173);

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
};

createServer(async (request, response) => {
    try {
        const url = new URL(request.url ?? "/", "http://localhost");
        if (url.pathname === "/__stub.js") {
            response.writeHead(200, { "content-type": TYPES[".js"] });
            response.end(await readFile(path.join(root, "e2e", "stub.js")));
            return;
        }
        if (url.pathname === "/favicon.ico") {
            // The popup has no page icon; answering keeps the browser from logging a 404 in every test.
            response.writeHead(204).end();
            return;
        }
        const relative = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
        const file = path.join(dist, relative === "" ? "popup.html" : relative);
        if (!file.startsWith(dist + path.sep)) {
            response.writeHead(403).end();
            return;
        }
        let body = await readFile(file);
        const type = TYPES[path.extname(file)] ?? "application/octet-stream";
        if (path.basename(file) === "popup.html") {
            body = Buffer.from(
                body
                    .toString("utf8")
                    .replace('<script type="module"', '<script src="/__stub.js"></script><script type="module"')
            );
        }
        response.writeHead(200, { "content-type": type, "cache-control": "no-store" });
        response.end(body);
    } catch {
        response.writeHead(404).end();
    }
}).listen(port, "127.0.0.1", () => console.log(`Serving dist/ on http://127.0.0.1:${port}`));
