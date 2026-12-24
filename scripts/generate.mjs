// Fetches deleminAPI's own Postman collection (v2.1), which delemin.com writes from the same source as its OpenAPI document, and
// saves it as delemin.postman_collection.json together with the environment delemin.postman_environment.json.
// Usage: node scripts/generate.mjs <url or file>
import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2] ?? "https://delemin.com/api/v1/postman.json";
const collection = JSON.parse(/^https?:/.test(src) ? await (await fetch(src)).text() : readFileSync(src, "utf8"));
if (!Array.isArray(collection.item) || !collection.info?.schema) throw new Error(`${src} is not a Postman collection`);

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
