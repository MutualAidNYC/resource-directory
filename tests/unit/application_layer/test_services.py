import pytest

from application_layer.publish import Published, select
from application_layer.services import list_services, service_detail
from application_layer.taxonomies import Terms
from data_layer.dataset import Dataset
from data_layer.ids import hsds_id
from models.hsds import Service
from tests.unit.application_layer.sample_pull import (
    ADDRESS,
    BROOKLYN,
    CITYWIDE,
    FRIDGE,
    HALL,
    ORG,
    ORPHAN,
    PHONE_FRIDGE,
    SAL_FRIDGE,
    SPANISH,
    edit,
    pull,
)

pytestmark = pytest.mark.unit


def detail(service_id: str, dataset: Dataset, published: Published, terms: Terms) -> Service:
    service = dataset.services.get(service_id)
    assert service is not None
    return service_detail(service, dataset, published, terms)


def test_list_is_sorted_by_name_ignoring_case():
    raw = pull()
    edit(raw, ORPHAN, name="a ride")  # last in the pull, first by name
    published = select(Dataset.from_pull(raw))

    assert [s.name for s in list_services(published)] == ["a ride", "Fridge", "Hotline"]


def test_detail(dataset: Dataset, published: Published, terms: Terms):
    fridge = detail(FRIDGE, dataset, published, terms)

    assert fridge.status == "active"
    assert fridge.organization_id == hsds_id("organizations", ORG)
    assert fridge.email == "fridge@example.org"
    assert fridge.assured_date == "2026-01-02"
    assert fridge.languages is not None
    assert [(lang.id, lang.code) for lang in fridge.languages] == [
        (hsds_id("languages", SPANISH), "es")
    ]
    assert fridge.attributes is not None and len(fridge.attributes) == 2
    assert fridge.phones is not None  # its other phone was deleted
    assert [p.id for p in fridge.phones] == [hsds_id("phones", PHONE_FRIDGE)]
    assert fridge.service_areas is not None
    assert [(a.id, a.name) for a in fridge.service_areas] == [  # in link order
        (hsds_id("service_areas", BROOKLYN), "Brooklyn"),
        (hsds_id("service_areas", CITYWIDE), "New York City (all boroughs)"),
    ]


def test_service_area_without_a_name_is_skipped():
    raw = pull()
    edit(raw, BROOKLYN, name=None)
    dataset = Dataset.from_pull(raw)

    fridge = detail(FRIDGE, dataset, select(dataset), Terms.from_dataset(dataset))

    assert fridge.service_areas is not None
    assert [a.name for a in fridge.service_areas] == ["New York City (all boroughs)"]


def test_detail_location(dataset: Dataset, published: Published, terms: Terms):
    fridge = detail(FRIDGE, dataset, published, terms)

    assert fridge.service_at_locations is not None
    [sal] = fridge.service_at_locations
    assert sal.id == hsds_id("service_at_location", SAL_FRIDGE)
    assert sal.service_id == fridge.id
    assert sal.location is not None
    assert sal.location_id == sal.location.id == hsds_id("locations", HALL)
    assert sal.location.location_type == "physical"
    assert sal.location.addresses is not None
    [address] = sal.location.addresses
    assert (address.id, address.address_type) == (hsds_id("addresses", ADDRESS), "physical")
