import pytest

from application_layer.publish import Published, select
from application_layer.taxonomies import (
    Terms,
    list_taxonomies,
    list_taxonomy_terms,
    service_attributes,
)
from data_layer.dataset import Dataset
from data_layer.ids import attribute_id, hsds_id
from tests.unit.application_layer.sample_pull import (
    COMMUNITY,
    FOOD,
    FRIDGE,
    HOTLINE,
    NEED,
    NOT_LISTED,
    SENIORS,
    edit,
    pull,
    rec,
)

pytestmark = pytest.mark.unit

ACCESS = "recTaxAccess00001"
RAMP = "recTermRamp000001"


def test_attributes_are_the_linked_terms(dataset: Dataset, terms: Terms):
    fridge = dataset.services.get(FRIDGE)
    assert fridge is not None

    attributes = service_attributes(fridge, terms)

    assert [a.taxonomy_term_id for a in attributes] == [
        hsds_id("taxonomy_terms", FOOD),
        hsds_id("taxonomy_terms", SENIORS),
    ]
    assert attributes[0].id == attribute_id(FRIDGE, FOOD)
    assert {a.link_id for a in attributes} == {hsds_id("services", FRIDGE)}
    assert {a.link_entity for a in attributes} == {"service"}


def test_term_in_no_taxonomy_is_not_a_category(dataset: Dataset, terms: Terms):
    fridge = dataset.services.get(FRIDGE)
    assert fridge is not None and NOT_LISTED in (fridge.taxonomy_terms or [])
    assert NOT_LISTED not in [t.id for t in terms.of(fridge)]


def test_deleted_term_is_skipped(dataset: Dataset, terms: Terms):
    hotline = dataset.services.get(HOTLINE)
    assert hotline is not None and hotline.taxonomy_terms
    assert terms.of(hotline) == []


def test_any_taxonomys_terms_are_published():
    # No taxonomy is named in the code: a new one in Airtable needs no change here.
    raw = pull()
    raw["taxonomies"].append(rec(ACCESS, name="Access"))
    raw["taxonomy_terms"].append(rec(RAMP, name="Ramp", taxonomy=[ACCESS]))
    edit(raw, HOTLINE, taxonomy_terms=[RAMP])
    dataset = Dataset.from_pull(raw)
    published, terms = select(dataset), Terms.from_dataset(dataset)

    assert "Ramp" in [t.name for t in list_taxonomy_terms(published, terms)]
    assert "Access" in [t.name for t in list_taxonomies(published, terms)]


def test_only_used_terms_are_published(published: Published, terms: Terms):
    listed = list_taxonomy_terms(published, terms)

    assert [t.name for t in listed] == ["Food", "Seniors"]
    assert listed[0].taxonomy == "MANYC Need"
    assert listed[0].taxonomy_id == hsds_id("taxonomies", NEED)
    assert listed[0].taxonomy_detail is not None
    assert listed[0].taxonomy_detail.id == hsds_id("taxonomies", NEED)


def test_only_taxonomies_with_used_terms(published: Published, terms: Terms):
    assert [t.id for t in list_taxonomies(published, terms)] == [
        hsds_id("taxonomies", NEED),
        hsds_id("taxonomies", COMMUNITY),
    ]
