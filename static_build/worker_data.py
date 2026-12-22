"""What the API's list routes (worker/) serve from memory: worker-data/data.json.

Built into the list routes' code when it's deployed:
- `info`: the `/api` response, from api.toml. The routes add `openapi_url` and
  `data_guide` from the request.
- `services`, `organizations`, `service_at_locations`, `taxonomies`, `taxonomy_terms`:
  every published record as an HSDS list item, unpaginated. The routes page and
  filter them.
- `service_terms`: each service's taxonomy term ids, for the taxonomy filters.
- `service_search`: each service's fields from the site's map data and its category
  names, so API search finds what the site's search finds.
"""

from __future__ import annotations

from typing import Any

from application_layer.map import MapData
from application_layer.organizations import list_organizations
from application_layer.publish import Published
from application_layer.services import list_services
from application_layer.taxonomies import Terms, service_attributes
from data_layer.ids import hsds_id
from models.hsds import HSDS_VERSION
from static_build.api_config import ApiConfig
from static_build.files import dump, dump_all
from static_build.records import Records

SEARCH_FIELDS = {
    "id",
    "name",
    "description",
    "address",
    "categories",
    "organization_name",
    "service_areas",
}


def worker_data(
    records: Records,
    published: Published,
    terms: Terms,
    map_data: MapData,
    api_config: ApiConfig,
) -> dict[str, Any]:
    categories = {
        hsds_id("services", s.id): [t.name for t in terms.of(s)] for s in published.services
    }
    return {
        "info": {"version": HSDS_VERSION, **api_config.api_info()},
        "services": dump_all(list_services(published)),
        "organizations": dump_all(list_organizations(published)),
        # List items name their location by location_id instead of nesting it.
        "service_at_locations": [
            dump(sal, exclude={"location"}) for sal in records.service_at_locations
        ],
        "taxonomies": dump_all(records.taxonomies),
        "taxonomy_terms": dump_all(records.taxonomy_terms),
        "service_terms": {
            hsds_id("services", s.id): [a.taxonomy_term_id for a in service_attributes(s, terms)]
            for s in published.services
        },
        "service_search": [
            {
                **s.model_dump(mode="json", include=SEARCH_FIELDS, exclude_none=True),
                "categories": categories[s.id],
            }
            for s in map_data.services
        ],
    }
