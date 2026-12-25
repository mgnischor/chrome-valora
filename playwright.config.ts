/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: playwright.config.ts
    Description: Configuration of the browser tests, which drive the built popup in Chrome.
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
import { defineConfig } from "@playwright/test";

const PORT = 4173;

/**
 * The tests run in the Chrome that is installed on the machine, so nothing has to be downloaded. Set `PW_CHANNEL`
 * to another channel (`chrome-beta`, `msedge`) or to an empty string to use Playwright's own Chromium, after
 * `npx playwright install chromium`.
 */
const channel = process.env.PW_CHANNEL ?? "chrome";

export default defineConfig({
    testDir: "e2e",
    testMatch: "**/*.spec.ts",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: [["list"]],
    use: {
        baseURL: `http://127.0.0.1:${PORT}`,
        // The size of an extension popup, which is fixed.
        viewport: { width: 640, height: 400 },
        ...(channel === "" ? {} : { channel }),
    },
    webServer: {
        command: "node e2e/serve.mjs",
        url: `http://127.0.0.1:${PORT}/popup.html`,
        reuseExistingServer: !process.env.CI,
        env: { PORT: String(PORT) },
    },
});
