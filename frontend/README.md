# Frontend

Next.js app for the Community Resources Library: a static site built from the files the static build writes. Nothing runs on a server, and the site doesn't call the API.

Setup and running the build are in the [root README](../README.md). This file covers what is specific to the frontend.

## Stack

- **Framework**: Next.js 16 (App Router), static export (`output: "export"`)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4. Colors are classes named as in the mutualaid.nyc theme. Shared class strings are in `src/lib/styles.ts`, icons in `src/components/ui/Icon.tsx` (the footer's social icons are inlined from Simple Icons, CC0).
- **Maps**: MapLibre GL with the [OpenFreeMap](https://openfreemap.org/) positron basemap; nearby pins cluster (MapLibre built-in).
- **Fonts**: Karla (body), Poppins (headings), and Francois One (short labels, `font-label`), loaded via `next/font/google`.

## Your own site

What belongs to Mutual Aid NYC is in these places. Change them to run the directory for another organization:

| What | Where |
|------|-------|
| Names, most copy (the "Share what you know" text is in `src/app/page.tsx`, and in `ShareSection.tsx` and `SuggestChange.tsx` in `src/components/ui/`), header, footer and social links, submit and suggest links, the data license, category filters, the map's starting view | `src/site.config.ts` |
| Logo | `public/logo.png` (square) |
| Share preview image | `public/share-preview.png` (1200×630), with its alt text in `src/site.config.ts`. Needs [`PRODUCTION_URL`](../README.md#frontend-settings) |
| Category icons | `public/icons/need_categories/` (below) |
| Search synonyms | `src/search-synonyms.json` (below) |
| Colors | `@theme` in `src/app/globals.css`, and the map pins' in `src/components/map/MapView.tsx` |
| Fonts | `src/app/layout.tsx` (`next/font` needs the font names in code) |
| The API's title, publisher and license | `../api.toml` (the API docs page's heading uses `owner.name` in `src/site.config.ts`) |

Leave `submitUrl`, `suggestUrl`, `newsletterUrl` or `dataLicense` out of the config to hide it. `suggestFormUrl` is optional (see below); without it, service and organization pages link to `suggestUrl`. If you change `dataLicense`, change `[license]` in `../api.toml` too.

**Suggest change form.** `suggestFormUrl` puts a "suggest change" form at the end of each service's and organization's page. It's a function that returns the form's embed URL. It's given the organization's name and, on a service's page, the service's name, in case your form can be prefilled:

```ts
// The same form everywhere
suggestFormUrl: () => 'https://example.org/change-form',

// With the organization filled in
suggestFormUrl: (organization = '') =>
    `https://example.org/change-form?organization=${encodeURIComponent(organization)}`,
```

The form's site must allow embedding. An Airtable form's frame resizes to fit it; for any other form, set the height in `src/components/ui/SuggestChange.tsx`.

**Category filters.** `categories` in the config lists the taxonomies the site shows, each with its filter's label and URL param (`category` or `community`; the param also sets the tags' color). The names must match `taxonomies` in the data; one that doesn't fails the site build. If you rename a taxonomy in Airtable, change it here too; until then the last deployed site stays up. The home page's category tiles come from the first taxonomy in the list (for MANYC, "MANYC Need": Food, Housing and so on). A taxonomy you leave out of `categories` gets no filter or tags, but people can still search by its category names.

**Category icons.** The home page's category tiles show `<slug>.png` from `public/icons/need_categories/`. The slug is the category name in lowercase with each run of other characters replaced by `-` ("Delivery/Transport" → `delivery-transport.png`). Square PNG, at least 60×60, shown at 28–40px, with empty alt text because the name is beside it. A category without an icon shows a plain circle. Renaming a category in Airtable means renaming its icon.

**Search synonyms.** `src/search-synonyms.json` is a list of groups of single words; a search for any word in a group also finds the others, as whole words, ranked after what was typed (`["lawyer", "attorney"]`). Lowercase, no punctuation. Words under 5 letters don't get a plural. Renaming a category in Airtable means checking this file.

## Data

`src/lib/data.ts` reads two files when the site builds:

| File | What the site uses it for |
|------|---------------------------|
| `api/download.json` | Every published service and organization: detail pages, addresses and map pins, the organizations list, categories, last-checked dates |
| `site-data/map.json` | Search fields, service areas (site-only, not HSDS) |

From `../dist` by default (`SITE_DATA_DIR` to change it). Missing files fail the build.

The API docs page (`/api-docs`) is built from `../static_build/openapi.json` by `src/lib/openapi.ts`, not from `dist/`, so a branch's preview shows that branch's description. A response or parameter the page can't show fails the build.

## My list

Visitors add services to their own list, then share or copy it as text, print it or download a CSV from `/list`. Share shows only in browsers with a share menu. The list is in `sessionStorage` (`src/lib/savedList.ts`): this browser tab only. `DETAILS` in `src/lib/listFile.ts` sets what the page, text and CSV include about each service; visitors can leave out details with the "Include" menu. The `/list` page holds every service and the browser makes the text and files, so the site never receives what's on a list.

## Search

`src/lib/search.ts` is shared with the API: `worker/` imports it, so a change here also changes the API's `search`. Only `noMatchHelp` is just for the site: when nothing matches every word, it suggests a spelling fix ("Did you mean…") and shows results that match some of the words. The API returns an empty list instead.
