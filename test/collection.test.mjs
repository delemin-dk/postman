import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const c = JSON.parse(readFileSync(new URL("../delemin.postman_collection.json", import.meta.url), "utf8"));
const env = JSON.parse(readFileSync(new URL("../delemin.postman_environment.json", import.meta.url), "utf8"));
const requests = items => items.flatMap(i => (i.item ? requests(i.item) : [i]));
const all = requests(c.item);

test("a v2.1 collection with every operation", () => {
  assert.equal(c.info.schema, "https://schema.getpostman.com/json/collection/v2.1.0/collection.json");
  assert.equal(c.info.name, "deleminAPI");
  assert.ok(all.length >= 120, `${all.length} requests`);
});

test("every request is filled in: a value for each part of the address, and a known company", () => {
  const named = new Set(c.variable.map(v => v.key));
  for (const r of all) {
    for (const part of r.request.url.path.filter(p => p.startsWith(":"))) {
      const v = (r.request.url.variable ?? []).find(x => x.key === part.slice(1));
      assert.ok(v?.value, `${r.name}: ${part}`);
      for (const [, name] of String(v.value).matchAll(/{{(\w+)}}/g)) assert.ok(named.has(name), `${r.name}: {{${name}}}`);
    }
  }
  assert.equal(c.variable.find(v => v.key === "cvr").value, "59388517");
});

test("OAuth 2.0 with PKCE at collection level, inherited by every request", () => {
  assert.equal(c.auth.type, "oauth2");
  const o = Object.fromEntries(c.auth.oauth2.map(x => [x.key, x.value]));
  assert.equal(o.grant_type, "authorization_code_with_pkce");
  assert.equal(o.challengeAlgorithm, "S256");
  assert.equal(o.authUrl, "https://delemin.com/oauth/authorize");
  assert.equal(o.accessTokenUrl, "https://delemin.com/api/public/oauth/token");
  assert.equal(o.clientId, "https://delemin.com/postman/oauth-client.json");
  assert.equal(o.scope, "api");
  for (const r of all) {
    assert.equal(r.request.auth, undefined, r.name);
    assert.ok(!(r.request.header ?? []).some(h => /^authorization$/i.test(h.key)), r.name);
    assert.deepEqual(r.request.url.host, ["{{baseUrl}}"], r.name);
  }
});

test("the environment holds no secret value", () => {
  const v = Object.fromEntries(env.values.map(x => [x.key, x]));
  assert.equal(v.baseUrl.value, "https://delemin.com/api/v1");
  assert.equal(v.apiKey.value, "");
  assert.equal(v.apiKey.type, "secret");
});

test("no old name, no em-dash, no personal address", () => {
  for (const f of ["delemin.postman_collection.json", "delemin.postman_environment.json", "README.md"]) {
    const t = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(t, /valoer|valør|vlr_|lovable\.app|xignotus|jkr@/i, f);
    assert.ok(!t.includes("—"), f);
  }
});
