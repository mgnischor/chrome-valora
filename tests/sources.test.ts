/*
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: tests/sources.test.ts
    Description: Unit tests for the central bank feeds: request URLs and the reading of real answers.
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
import { describe, expect, it } from "vitest";
import {
    SOURCE_ORIGINS,
    feedBank,
    feedOrigins,
    fxUrl,
    latestUntil,
    parseCsv,
    parseDayFirstDate,
    parseFx,
    parsePolicy,
    policyUrl,
    sgsLatestUrl,
    sgsUrl,
    type FxFeed,
    type PolicyFeed,
} from "../src/shared/sources";

const NOW = new Date(2026, 10, 18, 12, 0, 0).getTime();
const TODAY = "2026-11-18";

/** Answers captured from the real feeds (shortened where the feed sends many unused columns). */
const ANSWERS = {
    bcbPolicy:
        '[{"data":"10/11/2026","valor":"13.50"},{"data":"16/11/2026","valor":"13.75"},{"data":"09/12/2026","valor":"14.25"}]',
    bcbFx: '[{"data":"16/11/2026","valor":"5.7324"},{"data":"17/11/2026","valor":"5.7851"}]',
    ecbPolicy:
        'KEY,FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE,TITLE\nFM.B.U2.EUR.4F.KR.DFR.LEV,B,U2,2026-09-16,2.5,"Deposit facility - date of changes (raw data) - Level, euro area"\n',
    ecbFx: "KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS\nEXR.D.USD.EUR.SP00.A,D,USD,EUR,SP00,A,2026-11-18,1.0968,A\n",
    nyfed: '{ "refRates": [ { "effectiveDate": "2026-11-17", "type": "EFFR" ,"percentRate": 3.88 ,"targetRateFrom": 3.75 ,"targetRateTo": 4.00 } ] }',
    boePolicy: "DATE,IUDBEDR\n13 Nov 2026,4\n16 Nov 2026,4\n17 Nov 2026,4.25\n",
    boeFx: "DATE,XUDLUSS\n16 Nov 2026,1.3187\n17 Nov 2026,1.3205\n",
    boc: '{"terms":{"url":"https://www.bankofcanada.ca/terms/"},"observations":[{"d":"2026-11-17","V39079":{"v":"2.50"}}]}',
    bocFx: '{"observations":[{"d":"2026-11-17","FXUSDCAD":{"v":"1.4291"}}]}',
    nbpPolicy:
        '<stopy_procentowe data_publikacji="2026-03-05">\n<tabela id="stoproc">\n<pozycja\n id="ref"\n nazwa="Stopa referencyjna"\n name="Reference rate (minimum money market intervention rate)"\n odnosnik="1"\n oprocentowanie="3,75"\n trend = "spadek"\n obowiazuje_od="2026-03-05" />\n<pozycja\n id="lom"\n oprocentowanie="4,25"\n obowiazuje_od="2026-03-05" />\n</tabela></stopy_procentowe>',
    nbpFx: '{"table":"A","currency":"dolar amerykański","code":"USD","rates":[{"no":"224/A/NBP/2026","effectiveDate":"2026-11-18","mid":4.0170}]}',
    bis: "FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nD,IN,2026-10-19,5.5\n",
    cbr: '<?xml version="1.0" encoding="windows-1251"?><ValCurs Date="19.11.2026" name="Foreign Currency Market"><Valute ID="R01010"><CharCode>AUD</CharCode><Nominal>1</Nominal><Value>55,2573</Value><VunitRate>55,2573</VunitRate></Valute><Valute ID="R01235"><CharCode>USD</CharCode><Nominal>1</Nominal><Value>82,2281</Value><VunitRate>82,2281</VunitRate></Valute></ValCurs>',
    nbu: '[\n{ \n"r030":840,"txt":"Долар США","rate":45.202,"cc":"USD","exchangedate":"19.11.2026","special":"N"\n }\n]',
    tcmb: '<?xml version="1.0" encoding="UTF-8"?>\n<Tarih_Date Tarih="18.11.2026" Date="11/18/2026"  Bulten_No="2026/217" >\n<Currency CrossOrder="0" Kod="EUR" CurrencyCode="EUR"><ForexSelling>58.9</ForexSelling></Currency>\n<Currency CrossOrder="0" Kod="USD" CurrencyCode="USD">\n<Unit>1</Unit>\n<ForexBuying>50.3536</ForexBuying>\n<ForexSelling>50.4444</ForexSelling>\n</Currency></Tarih_Date>',
    frankfurter: '{"amount":1.0,"base":"USD","date":"2026-11-18","rates":{"INR":93.44,"JPY":159.42}}',
};

describe("parseCsv", () => {
    it("splits rows and fields", () => {
        expect(parseCsv("a,b,c\n1,2,3\n")).toEqual([
            ["a", "b", "c"],
            ["1", "2", "3"],
        ]);
    });

    it("keeps commas, doubled quotes and line breaks inside quoted fields", () => {
        expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n"two\nlines",z')).toEqual([
            ["a", "b"],
            ["x, y", 'say "hi"'],
            ["two\nlines", "z"],
        ]);
    });

    it("ignores blank lines", () => {
        expect(parseCsv("a\n\n\nb\n")).toEqual([["a"], ["b"]]);
        expect(parseCsv("")).toEqual([]);
    });
});

describe("parseDayFirstDate", () => {
    it("reads dd/MM/yyyy and dd.MM.yyyy", () => {
        expect(parseDayFirstDate("23/10/2026")).toBe("2026-10-23");
        expect(parseDayFirstDate("19.11.2026")).toBe("2026-11-19");
        expect(parseDayFirstDate("29/02/2028")).toBe("2028-02-29");
    });

    it.each(["31/02/2026", "2026-10-23", "1/1/2026", "", "32/01/2026", "00/01/2026", 5, null, undefined])(
        "rejects %j",
        (value) => {
            expect(parseDayFirstDate(value)).toBeNull();
        }
    );
});

describe("latestUntil", () => {
    it("ignores readings dated after today and picks the newest of the rest", () => {
        const series = [
            { data: "02/11/2026", valor: "13.75" },
            { data: "04/12/2026", valor: "13.50" },
            { data: "23/10/2026", valor: "13.75" },
        ];
        expect(latestUntil(series, TODAY)).toEqual({ date: "2026-11-02", value: 13.75 });
        expect(latestUntil(series, "2026-12-04")).toEqual({ date: "2026-12-04", value: 13.5 });
    });

    it("skips malformed entries and rejects anything that is not a list", () => {
        const messy = [null, 5, { data: "bad", valor: "1" }, { data: "01/01/2026", valor: "x" }];
        expect(latestUntil(messy, "2026-12-31")).toBeNull();
        expect(latestUntil([...messy, { data: "03/01/2026", valor: "1.5" }], "2026-12-31")).toEqual({
            date: "2026-01-03",
            value: 1.5,
        });
        expect(latestUntil({}, TODAY)).toBeNull();
        expect(latestUntil([], TODAY)).toBeNull();
    });
});

describe("request URLs", () => {
    it("ask the Central Bank of Brazil for the last 30 days, ending today", () => {
        expect(sgsUrl(432, NOW)).toBe(
            "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados?formato=json&dataInicial=19/10/2026&dataFinal=18/11/2026"
        );
        expect(sgsLatestUrl(13522)).toBe(
            "https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/1?formato=json"
        );
    });

    it("name the series of each feed", () => {
        expect(policyUrl({ kind: "ecb" }, NOW)).toContain("FM/B.U2.EUR.4F.KR.DFR.LEV");
        expect(fxUrl({ kind: "ecb" }, NOW)).toContain("EXR/D.USD.EUR.SP00.A");
        expect(policyUrl({ kind: "nyfed" }, NOW)).toBe(
            "https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json"
        );
        expect(policyUrl({ kind: "boe" }, NOW)).toContain("SeriesCodes=IUDBEDR");
        expect(policyUrl({ kind: "boe" }, NOW)).toContain("Datefrom=19/Oct/2026");
        expect(fxUrl({ kind: "boe" }, NOW)).toContain("SeriesCodes=XUDLUSS");
        expect(policyUrl({ kind: "boc" }, NOW)).toBe(
            "https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1"
        );
        expect(fxUrl({ kind: "boc", currency: "CAD" }, NOW)).toContain("/FXUSDCAD/");
        expect(policyUrl({ kind: "nbp" }, NOW)).toBe("https://static.nbp.pl/dane/stopy/stopy_procentowe.xml");
        expect(fxUrl({ kind: "nbp" }, NOW)).toBe("https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json");
        expect(policyUrl({ kind: "bis", area: "IN" }, NOW)).toContain("WS_CBPOL/1.0/D.IN?lastNObservations=1");
        expect(fxUrl({ kind: "cbr" }, NOW)).toBe("https://www.cbr.ru/scripts/XML_daily.asp");
        expect(fxUrl({ kind: "nbu" }, NOW)).toContain("valcode=USD");
        expect(fxUrl({ kind: "tcmb" }, NOW)).toBe("https://www.tcmb.gov.tr/kurlar/today.xml");
        expect(fxUrl({ kind: "frankfurter", currency: "INR" }, NOW)).toBe(
            "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR"
        );
    });

    it("only ever contact an origin that is in the list of source origins", () => {
        const policies: PolicyFeed[] = [
            { kind: "bcb" },
            { kind: "ecb" },
            { kind: "nyfed" },
            { kind: "boe" },
            { kind: "boc" },
            { kind: "nbp" },
            { kind: "bis", area: "JP" },
        ];
        const fx: FxFeed[] = [
            { kind: "bcb" },
            { kind: "ecb" },
            { kind: "boe" },
            { kind: "boc", currency: "CAD" },
            { kind: "nbp" },
            { kind: "cbr" },
            { kind: "nbu" },
            { kind: "tcmb" },
            { kind: "frankfurter", currency: "JPY" },
        ];
        for (const feed of policies) {
            expect(SOURCE_ORIGINS).toContain(new URL(policyUrl(feed, NOW)).origin);
            for (const origin of feedOrigins(feed, "policy")) expect(SOURCE_ORIGINS).toContain(origin);
        }
        for (const feed of fx) {
            expect(SOURCE_ORIGINS).toContain(new URL(fxUrl(feed, NOW)).origin);
            for (const origin of feedOrigins(feed, "fx")) expect(SOURCE_ORIGINS).toContain(origin);
        }
        expect(new Set(SOURCE_ORIGINS).size).toBe(SOURCE_ORIGINS.length);
        for (const origin of SOURCE_ORIGINS) expect(origin).toMatch(/^https:\/\/[a-z.-]+$/);
    });

    it("name the institutions", () => {
        expect(feedBank({ kind: "bcb" })).toBe("BCB");
        expect(feedBank({ kind: "bis", area: "IN" })).toBe("BIS");
        expect(feedBank({ kind: "frankfurter", currency: "INR" })).toBe("ECB");
    });
});

describe("parsePolicy", () => {
    it("reads the Selic target from the Central Bank of Brazil, skipping dates that have not come yet", () => {
        expect(parsePolicy({ kind: "bcb" }, ANSWERS.bcbPolicy, TODAY)).toEqual({ date: "2026-11-16", value: 13.75 });
    });

    it("reads the ECB deposit facility rate, with quoted fields containing commas", () => {
        expect(parsePolicy({ kind: "ecb" }, ANSWERS.ecbPolicy, TODAY)).toEqual({ date: "2026-09-16", value: 2.5 });
    });

    it("reads the effective federal funds rate", () => {
        expect(parsePolicy({ kind: "nyfed" }, ANSWERS.nyfed, TODAY)).toEqual({ date: "2026-11-17", value: 3.88 });
    });

    it("reads the newest Bank Rate of the Bank of England", () => {
        expect(parsePolicy({ kind: "boe" }, ANSWERS.boePolicy, TODAY)).toEqual({ date: "2026-11-17", value: 4.25 });
    });

    it("reads the overnight rate target of the Bank of Canada", () => {
        expect(parsePolicy({ kind: "boc" }, ANSWERS.boc, TODAY)).toEqual({ date: "2026-11-17", value: 2.5 });
    });

    it("reads the reference rate of the National Bank of Poland, which is written with a decimal comma", () => {
        expect(parsePolicy({ kind: "nbp" }, ANSWERS.nbpPolicy, TODAY)).toEqual({ date: "2026-03-05", value: 3.75 });
    });

    it("reads a rate republished by the BIS, and ignores a missing one", () => {
        expect(parsePolicy({ kind: "bis", area: "IN" }, ANSWERS.bis, TODAY)).toEqual({
            date: "2026-10-19",
            value: 5.5,
        });
        expect(
            parsePolicy(
                { kind: "bis", area: "ID" },
                "FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nD,ID,2026-11-08,NaN\n",
                TODAY
            )
        ).toBeNull();
    });

    it.each<PolicyFeed>([
        { kind: "bcb" },
        { kind: "ecb" },
        { kind: "nyfed" },
        { kind: "boe" },
        { kind: "boc" },
        { kind: "nbp" },
        { kind: "bis", area: "JP" },
    ])("gives null for an answer that is not what the $kind feed sends", (feed) => {
        for (const body of ["", "not json", "{}", "[]", "<html>Service unavailable</html>", "a,b\n1,2\n"]) {
            expect(parsePolicy(feed, body, TODAY), body).toBeNull();
        }
    });
});

describe("parseFx", () => {
    it("reads the commercial dollar of the Central Bank of Brazil", () => {
        expect(parseFx({ kind: "bcb" }, ANSWERS.bcbFx, TODAY)).toEqual({ date: "2026-11-17", value: 5.7851 });
    });

    it("inverts the ECB quote, which is dollars per euro", () => {
        const reading = parseFx({ kind: "ecb" }, ANSWERS.ecbFx, TODAY)!;
        expect(reading.date).toBe("2026-11-18");
        expect(reading.value).toBeCloseTo(1 / 1.0968, 10);
    });

    it("inverts the Bank of England quote, which is dollars per pound", () => {
        const reading = parseFx({ kind: "boe" }, ANSWERS.boeFx, TODAY)!;
        expect(reading.date).toBe("2026-11-17");
        expect(reading.value).toBeCloseTo(1 / 1.3205, 10);
    });

    it("reads the Canadian dollar per US dollar of the Bank of Canada", () => {
        expect(parseFx({ kind: "boc", currency: "CAD" }, ANSWERS.bocFx, TODAY)).toEqual({
            date: "2026-11-17",
            value: 1.4291,
        });
    });

    it("reads the mid rate of the National Bank of Poland", () => {
        expect(parseFx({ kind: "nbp" }, ANSWERS.nbpFx, TODAY)).toEqual({ date: "2026-11-18", value: 4.017 });
    });

    it("reads the ruble rate of the Bank of Russia, written with a decimal comma and dated for the next day", () => {
        expect(parseFx({ kind: "cbr" }, ANSWERS.cbr, TODAY)).toEqual({ date: "2026-11-19", value: 82.2281 });
    });

    it("reads the hryvnia rate of the National Bank of Ukraine", () => {
        expect(parseFx({ kind: "nbu" }, ANSWERS.nbu, TODAY)).toEqual({ date: "2026-11-19", value: 45.202 });
    });

    it("reads the selling rate of the dollar from the Central Bank of Turkey, not another currency's", () => {
        expect(parseFx({ kind: "tcmb" }, ANSWERS.tcmb, TODAY)).toEqual({ date: "2026-11-18", value: 50.4444 });
    });

    it("reads the ECB reference rate of a currency from Frankfurter", () => {
        expect(parseFx({ kind: "frankfurter", currency: "INR" }, ANSWERS.frankfurter, TODAY)).toEqual({
            date: "2026-11-18",
            value: 93.44,
        });
        expect(parseFx({ kind: "frankfurter", currency: "KRW" }, ANSWERS.frankfurter, TODAY)).toBeNull();
    });

    it.each<FxFeed>([
        { kind: "bcb" },
        { kind: "ecb" },
        { kind: "boe" },
        { kind: "boc", currency: "CAD" },
        { kind: "nbp" },
        { kind: "cbr" },
        { kind: "nbu" },
        { kind: "tcmb" },
        { kind: "frankfurter", currency: "JPY" },
    ])("gives null for an answer that is not what the $kind feed sends", (feed) => {
        for (const body of ["", "not json", "{}", "[]", "<html>Service unavailable</html>", "a,b\n1,2\n"]) {
            expect(parseFx(feed, body, TODAY), body).toBeNull();
        }
    });

    it("gives null for a quote that is zero or negative when it has to be inverted", () => {
        expect(parseFx({ kind: "ecb" }, "TIME_PERIOD,OBS_VALUE\n2026-11-18,0\n", TODAY)).toBeNull();
        expect(parseFx({ kind: "boe" }, "DATE,XUDLUSS\n17 Nov 2026,-1\n", TODAY)).toBeNull();
    });
});
