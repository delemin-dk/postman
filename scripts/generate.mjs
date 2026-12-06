// Builds delemin.postman_collection.json (Postman collection v2.1) from deleminAPI's OpenAPI document, and the environment
// delemin.postman_environment.json. Usage: node scripts/generate.mjs <url or file>
//
// After openapi-to-postmanv2 the collection is tidied for the Postman API Network:
// - folders by the operation's first tag, requests named by their summary, every example CVR set to a real company
// - auth at collection level: OAuth 2.0 (authorization code with PKCE, delemin's own server) – requests inherit it;
//   an API key works instead by switching the collection's auth to Bearer Token with {{apiKey}}
// - {{baseUrl}} for the server, no secrets anywhere
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Converter = require("openapi-to-postmanv2");

const src = process.argv[2] ?? "https://delemin.com/api/v1/openapi.json";
const text = /^https?:/.test(src) ? await (await fetch(src)).text() : readFileSync(src, "utf8");
const spec = JSON.parse(text);

const converted = await new Promise((resolve, reject) =>
  Converter.convert({ type: "string", data: text }, {
    folderStrategy: "Tags",
    requestNameSource: "Fallback",
    includeAuthInfoInExample: false,
    parametersResolution: "Example",
    optimizeConversion: true,
    stackLimit: 4,
  }, (err, res) => (err ? reject(err) : res.result ? resolve(res.output[0].data) : reject(new Error(res.reason)))));

const AUTH_URL = "https://delemin.com/oauth/authorize";
const TOKEN_URL = "https://delemin.com/api/public/oauth/token";
// delemin's own public client for Postman: a Client ID Metadata Document (no secret, PKCE S256), redirect to Postman's callbacks.
const CLIENT_ID = "https://delemin.com/postman/oauth-client.json";
const kv = o => Object.entries(o).map(([key, value]) => ({ key, value, type: typeof value === "boolean" ? "boolean" : "string" }));

const collection = {
  info: {
    name: "deleminAPI",
    description: [
      "Official data on Danish companies from the public registers – the Danish company register (CVR), annual reports filed with",
      "Erhvervsstyrelsen (normalised over the years), owners and management, share capital, Statstidende notices, properties,",
      "public contracts and grants.",
      "",
      "**Authentication.** The collection signs in with OAuth 2.0 (authorization code with PKCE) against delemin: open the",
      "collection's *Authorization* tab and click *Get New Access Token*, sign in and click *Tillad* / *Allow*. Or use an API key:",
      "create one under API-nøgler at https://delemin.com/app/api, put it in the environment's `apiKey`, and switch the",
      "collection's auth to *Bearer Token* with `{{apiKey}}`.",
      "",
      "**Prices.** On Pro and Team a call costs credits (2 for a look-up of one company, 5 for a search or a list, `ask` by use);",
      "free keys count calls in their monthly quota. Each answer carries `x-delemin-credits` and `x-ratelimit-remaining`.",
      "",
      "Documentation: https://delemin.com/developers/docs · OpenAPI: https://delemin.com/api/v1/openapi.json ·",
      "Terms: https://delemin.com/api-vilkaar. Amounts are in DKK.",
    ].join("\n"),
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    version: spec.info?.version,
  },
  auth: {
    type: "oauth2",
    oauth2: kv({
      grant_type: "authorization_code_with_pkce",
      challengeAlgorithm: "S256",
      authUrl: AUTH_URL,
      accessTokenUrl: TOKEN_URL,
      clientId: CLIENT_ID,
      scope: "api",
      useBrowser: true,
      client_authentication: "body",
      addTokenTo: "header",
      tokenName: "delemin",
    }),
  },
  variable: [{ key: "baseUrl", value: "https://delemin.com/api/v1", type: "string" }],
  item: converted.item,
};

const EXAMPLE_CVR = "24256790";
const walk = items => {
  for (const it of items) {
    if (it.item) { walk(it.item); continue; }
    delete it.request.auth; // inherit the collection's
    it.request.header = (it.request.header ?? []).filter(h => !/^authorization$/i.test(h.key));
    for (const v of it.request.url?.variable ?? []) if (v.key === "cvr") v.value = EXAMPLE_CVR;
    for (const r of it.response ?? []) {
      delete r.originalRequest?.auth;
      if (r.originalRequest?.header) r.originalRequest.header = r.originalRequest.header.filter(h => !/^authorization$/i.test(h.key));
    }
  }
};
walk(collection.item);

const environment = {
  name: "delemin",
  values: [
    { key: "baseUrl", value: "https://delemin.com/api/v1", type: "default", enabled: true },
    { key: "apiKey", value: "", type: "secret", enabled: true },
  ],
  _postman_variable_scope: "environment",
};

writeFileSync(new URL("../delemin.postman_collection.json", import.meta.url), `${JSON.stringify(collection, null, 2)}\n`);
writeFileSync(new URL("../delemin.postman_environment.json", import.meta.url), `${JSON.stringify(environment, null, 2)}\n`);
const count = items => items.reduce((n, it) => n + (it.item ? count(it.item) : 1), 0);
console.log(`${count(collection.item)} requests in ${collection.item.length} folders`);
