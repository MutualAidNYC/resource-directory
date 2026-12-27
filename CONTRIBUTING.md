# Contributing

This project turns Mutual Aid NYC's Airtable data into a static website and a read-only [HSDS](https://docs.openreferral.org/) API. See the [README](README.md) for how it works.

## Report a bug

Open an issue with the bug report template.

Please report security problems privately to the maintainers, not in a public issue.

## Suggest a feature

Open an issue that describes the feature and who it helps.

## Contribute code

1. Fork the repository, clone your fork, then follow the [Quick Start](README.md#quick-start-local-development) in the README. You don't need Airtable access: download production's data ([step 4](README.md#4-get-the-data)).
2. In your fork, create a branch from `main`. Update your fork's `main` from MutualAidNYC/resource-directory first.
3. Make your change, and update the README if it changes how something is set up or used.
4. Run the checks for the parts you changed (see [Testing and CI](README.md#testing-and-ci)). CI doesn't build the site, so if you changed `frontend/`, run `npm run build` there yourself.
5. Push the branch to your fork, and open a pull request against `main` in MutualAidNYC/resource-directory that says what changed and why. GitHub Actions runs the checks. If your PR doesn't get a Cloudflare Preview URL, a maintainer can push your branch to this repository to make one.

To add or upgrade a Python package, edit `requirements.in` or `requirements-dev.in`, run `pip-compile requirements.in && pip-compile requirements-dev.in`, and commit the `.in` and `.txt` files.

## Guidelines

- **Accessibility.** Frontend changes must meet [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).
- **Privacy.** Never commit `.env` files or tokens.
- **Publish only what's published.** Build every output from `Published` (`application_layer/publish.py`), never from a whole table.
- **One pull.** Fetch each Airtable table once, in bulk; never per record. Airtable's rate limit is shared with other tools.
- **Terms.** Code (including comments and tests), the API and all docs use HSDS's terms, **service** and **organization**, in the frontend too. Only text visitors see uses **resource** and **group**.
- **Python.** Follow [PEP 8](https://peps.python.org/pep-0008/), with type hints where practical, and give new functions a docstring. Run `ruff format .` before committing.
- **TypeScript.** In `frontend/`, follow the ESLint configuration. In `frontend/` and `worker/`, run `npm run format` (Prettier; one shared `.prettierrc.json` at the repo root) before committing.
- **Commits.** Use [conventional commit](https://www.conventionalcommits.org/) prefixes, such as `feat:`, `fix:` and `docs:`.

## Questions

Open an issue.
