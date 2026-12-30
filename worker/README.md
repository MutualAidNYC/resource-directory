# worker/

The Cloudflare Worker that serves the site and the API. Static files (the site and the API's records) come from `dist/public/`. The code runs only for `/api`, the five lists, 404s, and the Cron Triggers. See `run_worker_first` in `wrangler.jsonc`.

| File | What it does |
|------|--------------|
| `src/index.ts` | The Worker's entry: passes each request to `handle()` |
| `src/handler.ts` | Routing, methods, CORS, errors |
| `src/query.ts` | Reads and checks a list's query parameters |
| `src/lists.ts` | Filters, searches and pages the lists |
| `src/types.ts` | The shape of `dist/worker-data/data.json` |
| `src/worker-data.d.ts` | Declares the `worker-data` import (aliased to `data.json` in `wrangler.jsonc`) |
| `src/rebuild.ts` | The daily rebuild: the Cron Trigger POSTs the deploy hook |
| `src/alerts.ts` | The hourly check: posts to Slack about failed runs or a deploy over a day old |
| `scripts/assemble.mjs` | Writes `dist/public/` from the site, the API's files, `_headers` and `build-data.tar.gz` (the data build's output) |
| `scripts/build.sh` | Workers Builds' build command, production or preview (see [Deployment](#deployment)) |
| `scripts/fetch-data.sh` | Fills `dist/` from production's `build-data.tar.gz`, without an Airtable token |
| `scripts/airtable-rebuild.js` | Pasted into Airtable as an automation that rebuilds on `status` changes in the services table |
| `test/` | Vitest tests (`npm test`), run against `test/fixture.ts`, not real data |
| `_headers` | Response headers for static files |
| `wrangler.jsonc` | Cloudflare settings; `env.preview` is the preview Worker |

The list data (`dist/worker-data/data.json`, written by `python build_dataset.py`) is built into the code.

## Deployment

The site and the API deploy together to Cloudflare as one Worker, `resource-directory`. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) builds and deploys it when:

- There is a commit to the `main` branch.
- A service's `status` changes in Airtable: an automation runs `scripts/airtable-rebuild.js`.
- Once a day, with the Worker's Cron Trigger (`src/rebuild.ts`).

The last two POST the Worker's deploy hook.

Production builds in the daily rebuild's hour also post the build report's records to fix, each linked to Airtable, to `DIGEST_WEBHOOK_URL`. They post nothing when there's nothing to fix.

A second Cron Trigger runs `src/alerts.ts` every hour. It posts to Slack when runs of the Worker failed in the past hour, or when the Worker hasn't been deployed for over a day (the daily rebuild isn't landing, so the data may be out of date). It POSTs `{"text": "..."}`, Slack's incoming-webhook format, which can also be used with other messaging products. Without its secrets, each run fails on purpose; to go without alerts, remove `"17 * * * *"` from `triggers.crons` in `wrangler.jsonc`.

### Workers Builds settings

| Setting | Value |
|---------|-------|
| Branch | `main`; Builds for Preview branches off (other branches must not build with the Airtable token) |
| Root directory | `worker` |
| Build command | `cd .. && bash worker/scripts/build.sh` |
| Deploy command | `npx wrangler deploy --env=""` (the top-level settings, not `env.preview`) |
| Build variables | `AIRTABLE_BASE_ID`, `PRODUCTION_URL` (this site's address, for share previews). `AIRTABLE_CONFIG` if you use your own copy of `airtable.toml`; commit the copy |
| Build secrets | `AIRTABLE_API_KEY`, and `DIGEST_WEBHOOK_URL` (a Slack incoming webhook for the daily digest of records to fix). Each a build variable set to encrypted |
| Deploy hook | One, on `main`. Its URL is a secret |
| Runtime secrets | `DEPLOY_HOOK_URL`: the hook's URL, for the daily rebuild. For the hourly check: `ALERTS_WEBHOOK_URL` (a Slack incoming webhook), `ANALYTICS_API_TOKEN` (an API token that can only read account analytics) and `ACCOUNT_ID` |

Builds use the Node and Python versions in `.nvmrc` and `.python-version`. Keep Python at the [build image's](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/) own version, or each build spends minutes installing one.

### Previews

A second Worker, `resource-directory-preview`, gives every branch a Preview URL ([Worker Previews](https://developers.cloudflare.com/workers/previews/)), and Cloudflare comments it on the branch's PR. It has no Airtable token, so it builds from production's `/build-data.tar.gz`: previews show changes to the site and the Worker, not to `build_dataset.py`. Builds of `main` deploy a copy of production to it.

Its settings differ from production's in:

| Setting | Value |
|---------|-------|
| Branch | `main`; Builds for Preview branches on |
| Build command | `cd .. && bash worker/scripts/build.sh preview` |
| Deploy command | `npx wrangler deploy --env preview` |
| Preview command | `npx wrangler preview --env preview` |
| Build variables | `PRODUCTION_URL`, set on both the **Production** and **Previews Base** tabs (preview builds use only Previews Base). No Airtable token |
| Deploy hook, runtime secrets, Cron Triggers | None |

### Deploying manually

Needs a Cloudflare account with access to the Worker. From the repo root:

```bash
python build_dataset.py                    # pull Airtable, write dist/
(cd frontend && npm ci && npm run build)   # build the site
cd worker
npm ci
npx wrangler login                         # once per machine
npm run assemble                           # write dist/public/
npx wrangler deploy --env=""
```

The next build from Workers Builds replaces a manual deploy.
