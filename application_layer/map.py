"""The site's own data: every published service for the map and search, plus the areas.

Site-only, not HSDS and not part of the API: the build writes it to
site-data/map.json (build_dataset.py). Categories and pins aren't here: the site reads
them from the services' `attributes` and `service_at_locations` in the full download.
Addresses come only from locations linked through service_at_location, never from the
service's organization.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from pydantic import BaseModel

from application_layer import records
from application_layer.publish import Published
from data_layer.dataset import Dataset
from data_layer.ids import hsds_id
from models.airtable import LocationResponse, ServiceAreaResponse, ServiceResponse

# HSDS address fields in display order. address_2 carries floor / suite detail
_DISPLAY_PARTS = ("address_1", "address_2", "city", "state_province", "postal_code")


class MapService(BaseModel):
    id: str
    name: str
    description: str | None = None
    address: str | None = None
    url: str | None = None
    organization_name: str | None = None
    service_areas: list[str] = []


class MapData(BaseModel):
    services: list[MapService]
    serviceAreas: list[str]


AreaOrder = Callable[[str], tuple[int, float, str]]


def map_data(dataset: Dataset, published: Published) -> MapData:
    """Published services by name, and the service areas the site filters on.

    Name order, ignoring case, like the API's lists (`list_services`), so search ties come
    out the same on the site and in the API.
    """
    areas = {a.id: a for a in dataset.service_areas.all() if a.name}
    orders = {a.name: a.order for a in areas.values()}

    def area_order(name: str) -> tuple[int, float, str]:
        # Airtable's x-order first; areas without one after, by name.
        order = orders.get(name)
        return (0, order, name) if order is not None else (1, 0.0, name)

    services = [
        _map_service(s, dataset, published, areas, area_order)
        for s in sorted(published.services, key=lambda s: s.name.lower())
    ]
    area_names = {a for s in services for a in s.service_areas}
    return MapData(
        services=services,
        serviceAreas=sorted(area_names, key=area_order),
    )


def _map_service(
    service: ServiceResponse,
    dataset: Dataset,
    published: Published,
    areas: dict[str, ServiceAreaResponse],
    area_order: AreaOrder,
) -> MapService:
    places = [place for _, place in records.service_places(dataset, service)]
    organization = published.organization_for(service)
    names = [str(areas[a].name) for a in service.service_areas or [] if a in areas]
    return MapService(
        id=hsds_id("services", service.id),
        name=service.name,
        description=service.description,
        address=_addresses(dataset, places),
        url=service.url,
        organization_name=organization.name if organization else None,
        service_areas=sorted(names, key=area_order),
    )


def _addresses(dataset: Dataset, places: list[LocationResponse]) -> str | None:
    """Every address of the places, each once. No address record means no address."""
    lines = [
        format_address(address.model_dump())
        for place in places
        for address in dataset.addresses.get_bulk(place.addresses or [])
    ]
    return "; ".join(dict.fromkeys(filter(None, lines))) or None


def format_address(fields: dict[str, Any]) -> str:
    """Join an Airtable address record's fields into one display string.

    Missing and empty parts are skipped. Values are whitespace-normalised
    because some address fields can be long-text fields in Airtable (in Mutual
    Aid NYC's base: `city`, `state_province`, `postal_code`) and carry stray
    newlines that would break a one-line address.
    """
    parts = []
    for key in _DISPLAY_PARTS:
        value = fields.get(key)
        if value is None:
            continue
        text = " ".join(str(value).split())
        if text:
            parts.append(text)
    return ", ".join(parts)
