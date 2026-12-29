import pytest

from application_layer.map import map_data
from application_layer.publish import Published, select
from data_layer.dataset import Dataset
from data_layer.ids import hsds_id
from tests.unit.application_layer.sample_pull import (
    ADDRESS,
    FRIDGE,
    HALL,
    SAL_FRIDGE,
    edit,
    pull,
    rec,
    record_ids_in,
)

pytestmark = pytest.mark.unit

ANNEX = "recLocAnnex000001"
ANNEX_ADDRESS = "recAddressAnnex01"
SAL_ANNEX = "recSalAnnex000001"


def test_address_comes_from_service_at_location(dataset: Dataset, published: Published):
    fridge, hotline, orphan = map_data(dataset, published).services

    assert fridge.id == hsds_id("services", FRIDGE)
    assert fridge.address == "1 Main St, New York, NY, 10001"
    assert fridge.organization_name == "org A"
    # Hotline: no location, so no address (never the organization's).
    assert hotline.address is None
    assert orphan.organization_name is None


def test_location_without_an_address_has_none():
    # No fallback to the location's name: incomplete data shows up as missing, not guessed.
    raw = pull()
    edit(raw, HALL, addresses=[])
    dataset = Dataset.from_pull(raw)

    fridge = map_data(dataset, select(dataset)).services[0]

    assert fridge.address is None


def test_address_has_every_location_with_or_without_coordinates():
    raw = pull()
    raw["addresses"].append(rec(ANNEX_ADDRESS, address_1="2 Side St", city="New York"))
    raw["locations"].append(rec(ANNEX, addresses=[ANNEX_ADDRESS]))
    raw["service_at_location"].append(rec(SAL_ANNEX, locations=[ANNEX]))
    edit(raw, FRIDGE, service_at_locations=[SAL_FRIDGE, SAL_ANNEX])
    dataset = Dataset.from_pull(raw)

    fridge = map_data(dataset, select(dataset)).services[0]

    assert fridge.address == "1 Main St, New York, NY, 10001; 2 Side St, New York"


def test_an_address_two_locations_share_is_listed_once():
    raw = pull()
    raw["locations"].append(rec(ANNEX, addresses=[ADDRESS]))
    raw["service_at_location"].append(rec(SAL_ANNEX, locations=[ANNEX]))
    edit(raw, FRIDGE, service_at_locations=[SAL_FRIDGE, SAL_ANNEX])
    dataset = Dataset.from_pull(raw)

    fridge = map_data(dataset, select(dataset)).services[0]

    assert fridge.address == "1 Main St, New York, NY, 10001"


def test_services_are_in_name_order_like_the_api():
    raw = pull()
    edit(raw, FRIDGE, name="zebra Fridge")  # first in the pull, last by name (case ignored)
    dataset = Dataset.from_pull(raw)

    services = map_data(dataset, select(dataset)).services

    assert [s.name for s in services] == ["Hotline", "Orphan", "zebra Fridge"]


def test_service_areas_in_airtable_order(dataset: Dataset, published: Published):
    data = map_data(dataset, published)

    assert data.services[0].service_areas == ["New York City (all boroughs)", "Brooklyn"]
    assert data.serviceAreas == ["New York City (all boroughs)", "Brooklyn"]


def test_map_has_no_airtable_ids(dataset: Dataset, published: Published):
    assert record_ids_in(map_data(dataset, published).model_dump()) == []
