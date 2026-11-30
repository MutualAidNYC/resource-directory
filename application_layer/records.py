"""HSDS objects for linked records (phones, languages, service areas, locations, addresses).

Shared by the service and organization outputs. Links to records missing from the
pull (deleted, or in a table the config leaves out) are skipped.
"""

from __future__ import annotations

from data_layer.dataset import Dataset
from data_layer.ids import hsds_id
from models.airtable import LocationResponse, ServiceAtLocationResponse, ServiceResponse
from models.hsds import Address, Language, Location, Phone, ServiceArea


def service_places(
    dataset: Dataset, service: ServiceResponse
) -> list[tuple[ServiceAtLocationResponse, LocationResponse]]:
    """The service's service_at_location records, each with its location, in link order.

    Find where a service is offered. A service_at_location without a location (none
    linked, or not in the pull) says nothing about where, so it's skipped and never
    published. A service with no location (hotlines, online resources) gets an empty list.
    """
    sals = dataset.service_at_location.get_bulk(service.service_at_locations or [])
    found = [(sal, dataset.locations.get(sal.location_id or "")) for sal in sals]
    return [(sal, place) for sal, place in found if place is not None]


def phones(dataset: Dataset, ids: list[str] | None) -> list[Phone]:
    """The linked phone records, in link order."""
    return [
        Phone(id=hsds_id("phones", p.id), number=p.number)
        for p in dataset.phones.get_bulk(ids or [])
    ]


def languages(dataset: Dataset, ids: list[str] | None) -> list[Language]:
    """The linked language records, in link order."""
    return [
        Language(id=hsds_id("languages", lang.id), name=lang.name, code=lang.code)
        for lang in dataset.languages.get_bulk(ids or [])
    ]


def service_areas(dataset: Dataset, ids: list[str] | None) -> list[ServiceArea]:
    """The linked service area records with a name, in link order."""
    return [
        ServiceArea(id=hsds_id("service_areas", a.id), name=a.name)
        for a in dataset.service_areas.get_bulk(ids or [])
        if a.name
    ]


def addresses(dataset: Dataset, ids: list[str] | None) -> list[Address]:
    """The linked address records, in link order."""
    return [
        Address(
            id=hsds_id("addresses", a.id),
            address_1=a.address_1,
            address_2=a.address_2,
            city=a.city,
            state_province=a.state_province,
            postal_code=a.postal_code,
            country=a.country,
            address_type=a.address_type,
        )
        for a in dataset.addresses.get_bulk(ids or [])
    ]


def location(dataset: Dataset, record: LocationResponse) -> Location:
    """One location record with its addresses."""
    return Location(
        id=hsds_id("locations", record.id),
        location_type=record.location_type,
        name=record.name,
        latitude=record.latitude,
        longitude=record.longitude,
        addresses=addresses(dataset, record.addresses),
    )
