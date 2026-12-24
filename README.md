# deleminAPI for Postman

A Postman collection (v2.1) of **deleminAPI** – official data on Danish companies from the public registers: every operation,
grouped as on delemin's developer pages, filled in with an example that can be sent as it stands. delemin.com serves the same
collection at https://delemin.com/api/v1/postman.json, written from the same source as
[the OpenAPI document](https://delemin.com/api/v1/openapi.json).

| File | What it is |
| --- | --- |
| [`delemin.postman_collection.json`](delemin.postman_collection.json) | The collection |
| [`delemin.postman_environment.json`](delemin.postman_environment.json) | An environment with `baseUrl` and an empty `apiKey` |

## Use

1. In Postman: **Import** → paste `https://delemin.com/api/v1/postman.json` (or choose the two files in this repository).
2. Sign in: open the collection's **Authorization** tab → **Get New Access Token** → sign in to delemin and click
   **Tillad** / **Allow** → **Use Token**. The collection uses OAuth 2.0 (authorization code with PKCE, scope `api`) with
   delemin's own public client for Postman – no client secret, nothing to register.
3. Or use an API key: create one under **API-nøgler** at https://delemin.com/app/api, put it in the environment's `apiKey`
   (a secret variable), and set the collection's auth to **Bearer Token** with `{{apiKey}}`.
4. Send **Companies → Company profile** – the examples look up FOSS A/S (CVR 59388517). Change the collection's variable `cvr` to
   look up another company. Ids of persons and of your own lists, segments, pipelines and webhooks are variables too.

On Pro and Team a call costs credits (2 for a look-up of one company, 5 for a search or a list); free keys count calls in
their monthly quota. Each answer carries `x-delemin-credits` and `x-ratelimit-remaining`. Amounts are in DKK.

## Regenerate

```bash
npm run generate   # fetches the collection delemin.com serves
npm test
```

CI checks weekly whether the collection delemin.com serves is still the one here. `.github/workflows/postman.yml` updates the
collection in Postman through the Postman API when the repository variable `POSTMAN_COLLECTION_UID` and the secret
`POSTMAN_API_KEY` are set.

Documentation: https://delemin.com/developers/docs · Terms of the data: https://delemin.com/api-vilkaar

## Dansk

En Postman-samling af **deleminAPI** – officielle data om danske selskaber – hvor hvert kald er udfyldt med et eksempel. Vælg
**Import** i Postman, og indsæt `https://delemin.com/api/v1/postman.json`. Åbn samlingens **Authorization**, klik
**Get New Access Token**, log ind med delemin og klik **Tillad**. Alternativt en API-nøgle fra https://delemin.com/app/api i
miljøets `apiKey` (Bearer Token).

---

MIT licence (this repository). The data and the service are not open source – see https://delemin.com/api-vilkaar.
delemin is run by delemin.tech_ ApS.
