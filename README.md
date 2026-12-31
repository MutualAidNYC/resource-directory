# Mutual Aid NYC Resource Directory

Powers the Mutual Aid NYC Community Resources Library. A build pulls the directory's data from an [Airtable](https://airtable.com) base and turns it into a static website and a read-only [HSDS](https://docs.openreferral.org/) API.

It follows the core Human Services Data Specification (HSDS) from the [Open Referral Initiative](https://openreferral.org/), and the build checks every record against HSDS's JSON Schemas.

Note: The code and API use HSDS's terms "service" and "organization". The site says "resource", and "group / organization" ("group" for short), to better align with the domain of mutual aid.

## How it works

Data is edited in Airtable, turned into files by two builds, and served by a Cloudflare Worker as the website and the API.

```mermaid
flowchart LR
  accTitle: How the directory is built and served
  accDescr: Airtable feeds the data build. The data build feeds the website build. The API files and the website files go to the Cloudflare Worker, which serves them to visitors.
  airtable["Airtable<br>(where the data is maintained)"]
  build["Data build<br>(Python)"]
  site["Website build<br>(Next.js)"]
  worker["Cloudflare Worker<br>(serves the files;<br>paginates and searches the API's lists)"]
  people["Visitors and<br>API users"]
  airtable --> build
  build -- "API files" --> worker
  build -- "site data" --> site
  site -- "website files" --> worker
  worker --> people
```

1. **Airtable** is where the data is maintained.
2. **The data build** (`build_dataset.py`, Python) pulls specified tables/fields from Airtable, keeps only published services and what they link to, and checks each record against HSDS. It writes the API's records as JSON files, plus the data the site and the Worker need.
3. **The website** (`frontend/`, Next.js) is built from that data into plain HTML, CSS and JavaScript. It has no server and doesn't call the API.
4. **The Worker** (`worker/`, Cloudflare) serves the website and the API at `/api`. Single records are static files. The lists (`/api/services` and others) run a little code, because they need paging and search.

To change what's live: edit in Airtable. Changing a service's `status` rebuilds the site; other edits go live with the daily rebuild (see [Deployment](#deployment)). To run everything locally, see [Quick Start](#quick-start-local-development).

## Repository layout

| Folder | What's in it |
|--------|--------------|
| `data_layer/` | The one bulk Airtable pull, the in-memory `Dataset`, public ids |
| `application_layer/` | What may be published (`publish.py`), and the services, organizations, categories and map data built from it |
| `static_build/` | Writes the API files and Worker data, checks them against HSDS, prints the build report, posts the digest |
| `models/` | Pydantic models: Airtable records in, HSDS objects out |
| `frontend/` | The website ([frontend README](frontend/README.md)) |
| `worker/` | The Cloudflare Worker and deploy scripts ([worker README](worker/README.md)) |
| `schemas/hsds/` | Vendored HSDS JSON Schemas ([README](schemas/hsds/README.md)) |
| `tests/unit/`, `tests/integration/` | Python tests (see [Testing and CI](#testing-and-ci)) |

Each Python module starts with a docstring saying what it does.

## Prerequisites

- Node.js 26+ (`.nvmrc`)
- To build the data from Airtable:
  - Python 3.14+
  - An Airtable base with the tables described in [Airtable base](#airtable-base)
  - An Airtable personal access token with only the `data.records:read` scope. Don't use a token with write access.

To work on the site or the Worker only, you don't need Python or a token: download production's data instead ([step 4](#4-get-the-data)).

## Quick Start (Local Development)

### 1. Clone the repository

```bash
git clone https://github.com/MutualAidNYC/resource-directory.git
cd resource-directory
```

### 2. Set up Python

Skip steps 2 and 3 if you'll download production's data in step 4.

```bash
# Create and activate virtual environment (Python 3.14+)
python3.14 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt -r requirements-dev.txt
```

### 3. Add your Airtable settings

```bash
cp .env.example .env
```

Set these in `.env` (create a token at https://airtable.com/create/tokens):

```env
AIRTABLE_API_KEY=pat...your_personal_access_token
AIRTABLE_BASE_ID=app...your_base_id
```

The base id is the `app…` part of the base's URL: `https://airtable.com/appXXXXXXXXX/…`.

### 4. Get the data

With an Airtable token (steps 2–3), build it:

```bash
python build_dataset.py   # repo root: pulls Airtable, writes dist/
```

Without a token, download what production last built. Ask a maintainer for `PRODUCTION_URL`. The download won't show changes to the data build or newer Airtable edits:

```bash
PRODUCTION_URL=https://… bash worker/scripts/fetch-data.sh   # writes dist/
```

### 5. Run the site and the API

```bash
cd frontend
npm install
npm run build             # writes frontend/out/
cd ../worker
npm install
npm run dev               # http://localhost:8787: the site, and the API at /api
```

`npm run dev` writes `dist/public/` and serves it the way Cloudflare does. It needs no Cloudflare account.

### 6. Optional: work on the site with live reload

```bash
cd frontend
npm run dev               # http://localhost:3000; reloads as you edit; no API
```

To pick up new data from Airtable, rerun step 4.

## Testing and CI

Run the checks for the parts you changed:

| Where | Checks |
|-------|--------|
| Repo root (venv active) | `pytest tests/unit`, `ruff check .`, `ruff format --check .`, `pyright` |
| `frontend/` | `npm test`, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run build` (needs the data from [step 4](#4-get-the-data)) |
| `worker/` | `npm test`, `npm run format:check`, `npm run typecheck` |

To run all the tests, from the repo root (venv active):

```bash
pytest tests/unit && npm --prefix frontend test && npm --prefix worker test
```

The unit tests need no Airtable access and include the HSDS schema check. `pytest tests/unit --cov` fails below 94% coverage.

`pytest -m integration tests/integration` reads the real base. It needs the token in `.env` and is skipped without one.

GitHub Actions runs these checks on every pull request and on pushes to `main` (`.github/workflows/checks.yml`). It has no data or token, so it doesn't run the integration tests or `npm run build` in `frontend/`.

## Static build

`python build_dataset.py` writes:

- `dist/api/`: the API's static files (one per record, the full download, the OpenAPI description).
- `dist/site-data/map.json`: the site's own data read when the site builds: search fields, service areas.
- `dist/worker-data/data.json`: the lists, filters and search fields the API's code serves. Built into that code.

The deploy also publishes all three as `/build-data.tar.gz`, for previews and [step 4](#4-get-the-data).

Then:

- It prints a build report of what to fix in Airtable. Schema problems go in the report; they don't fail the build.
- It fails only if the pull fails or finds no published services.
- The HSDS version is `HSDS_VERSION` in `models/hsds.py`. Its schemas, and how to upgrade, are in [`schemas/hsds/`](schemas/hsds/README.md).

## Airtable base

The build requests only the tables and fields listed in `airtable.toml`, so private/internal fields never leave Airtable. Field names must match Airtable exactly. A table's optional `filter` limits which records are pulled. Tables and fields left out are treated as empty.

To add a new field, also add it to its models in `models/airtable.py` and `models/hsds.py`, and set it in `application_layer/`.

The base needs:

- **Publishing.** The `services` filter in `airtable.toml` decides which services are published (Mutual Aid NYC's: `{status} = 'Published'`). Without a filter, every service is published. An organization is shown only if it has a published service. The `organizations` filter can exclude more (Mutual Aid NYC's excludes "Do Not Publish").
- **Categories.** Services link to `taxonomy_terms`, and each term to its taxonomy in `taxonomies`. Every linked term that belongs to a taxonomy is published. `frontend/src/site.config.ts` sets which taxonomies are filters and tags on the site.
- **Locations.** Services link to locations only through `service_at_location`. Coordinates are on `locations` (`latitude`, `longitude`). This app doesn't geocode: add coordinates in Airtable.
- **Service areas.** Services link to the areas they're for (not where they're located) through `service_areas`. An area's `x-order` sets its place in the site's area filter. Service areas are optional. If every service should have one, set `require_service_area = true` in `airtable.toml` (Mutual Aid NYC's setting), and the build report and digest will list published services without one.
- **Ids.** Public ids (UUIDs) are made from Airtable record ids, so no id field is needed. Moving records to another base or table changes their ids.

### Connecting your own base

1. Edit `airtable.toml`. For each table, set `id` to its Airtable table id (`tbl…`, under **Help → API documentation**), or leave `id` out if the Airtable table has the same name as the section (for example `services`). List the fields to read and set the filters. The tests check Mutual Aid NYC's settings. If you change the `services` or `organizations` filter, update `tests/unit/data_layer/test_airtable_config.py`; if you leave out tables or fields, update `tests/unit/data_layer/test_dataset.py`.
2. In `.env`, set `AIRTABLE_BASE_ID`.
3. Run `python build_dataset.py` and fix what the build report lists.
4. Set the API's title and publisher in `api.toml`.
5. For the site's name, links, category filters, logo, icons and colors, see "Your own site" in the [frontend README](frontend/README.md#your-own-site).

## API

A read-only [HSDS](https://docs.openreferral.org/en/latest/hsds/api_reference.html) API at `/api`.

| Endpoint | Served as | Returns |
|----------|-----------|---------|
| `/api` | code | API info: HSDS version, publisher, `openapi_url`, `data_guide` (the docs page) |
| `/api/services`, `/api/organizations`, `/api/service_at_locations`, `/api/taxonomies`, `/api/taxonomy_terms` | code | An HSDS list, paginated |
| `/api/<list>/{id}` | static file | One record, fully nested |
| `/api/download.json` | static file | Every published record |
| `/api/openapi.json` | static file | The OpenAPI description |

`/api/organizations/{id}` includes the organization's locations and phones but not its services. For those, use `/api/services?organization_id={id}`.

Each list's parameters and limits are in `static_build/openapi.json`, shown on the site's `/api-docs` page (a change there shows at the next build). Bad requests, including HSDS parameters this API doesn't support, get a 400 with `{"error": "…"}`. Only GET and HEAD are allowed, plus OPTIONS for CORS preflights.

## Configuration

### Files

| File | Read by | Committed |
|------|---------|-----------|
| `.env` (repo root) | `build_dataset.py` | No: it holds your Airtable token |
| `airtable.toml` | `build_dataset.py` | Yes |
| `api.toml` | `build_dataset.py`: the API's title, description, publisher and license | Yes |
| `frontend/src/site.config.ts` | The site's build: names, copy, links, the data license it shows, category filters, the map's starting view | Yes |
| `frontend/.env.local` | `npm run dev` and `npm run build` in `frontend/`. Optional; copy `frontend/.env.example` | No |
| `worker/wrangler.jsonc` | wrangler: `npm run dev` in `worker/`, and deploys | Yes |

### Build settings (`.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `AIRTABLE_API_KEY` | *(required)* | Airtable personal access token (read-only) |
| `AIRTABLE_BASE_ID` | *(required)* | Airtable base id (`appXXXXXXXXX`) |

### Frontend settings

| Variable | Default | Description |
|----------|---------|-------------|
| `SITE_DATA_DIR` | `../dist` | The build's output folder, relative to `frontend/` |
| `PRODUCTION_URL` | *(none)* | The deployed site's full address (`https://…`). Without it, share previews have no image |
| `NEXT_PUBLIC_BASEMAP_STYLE_URL` | OpenFreeMap positron | The map's basemap style URL |

`NEXT_PUBLIC_` variables are public. Put secrets only in the root `.env`.

## Troubleshooting

### The build fails

The build prints the reason:

- **`missing or invalid settings: …`**: set the named variables in `.env` (see [step 3](#3-add-your-airtable-settings)).
- **`Airtable request failed (401, 403 or 404 …)`**: check that the token is valid, has the `data.records:read` scope and access to the base in `AIRTABLE_BASE_ID`, and that the table ids in `airtable.toml` belong to that base (see [Connecting your own base](#connecting-your-own-base)).
- **`no published services in the pull`**: the `services` filter in `airtable.toml` matches no records. Check it against the status values in Airtable.

### The site build fails with "Site data not found"

The site reads `dist/api/download.json` and `dist/site-data/map.json`. From the repo root, run `python build_dataset.py`, or download production's data with `worker/scripts/fetch-data.sh` (see [step 4](#4-get-the-data)).

### Map pins are missing

A service gets a pin for each of its locations with coordinates, found through `service_at_location`. There is no fallback.

- **The location has no coordinates.** Add `latitude` and `longitude` to the location in Airtable. The build report lists locations with an address but no coordinates.
- **The service has no location.** Link it to a location through `service_at_location`.

## Deployment

The site and the API deploy together to Cloudflare as one Worker. Workers Builds deploys it on every commit to `main`, when a service's `status` changes in Airtable, and once a day. Each PR from a branch in this repository gets a Preview URL, built from production's data. Settings, alerts, previews and manual deploys: [worker README](worker/README.md#deployment).

## Before launch

Until the site launches, it asks search engines not to index it. To launch, remove that from all three places:

- `frontend/src/app/layout.tsx`: `robots: { index: false }`
- `worker/_headers`: the `X-Robots-Tag: noindex` rule
- `worker/src/handler.ts`: `NOINDEX`, and the `x-robots-tag` check in `worker/test/handler.test.ts`

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Credits

Adapted from code developed by [Sarapis](https://sarapis.org/), this repo is maintained by [Mutual Aid NYC](https://mutualaid.nyc) volunteers. Sarapis also maintains an implementation at [sarapis/hsd](https://github.com/sarapis/hsd).

## License

**Code:** [MIT](LICENSE), except the vendored HSDS schemas in `schemas/hsds/` and `static_build/openapi.json` (adapted from HSDS's OpenAPI description): © Open Referral, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

**Data:** the service and organization data on the site and in the API is from Mutual Aid NYC, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Set it in both `api.toml` and `frontend/src/site.config.ts`.
