import pytest

from application_layer.organizations import list_organizations, organization_detail
from application_layer.publish import Published, select
from data_layer.dataset import Dataset
from data_layer.ids import hsds_id
from tests.unit.application_layer.sample_pull import (
    ADDRESS,
    HALL,
    ORG,
    PHONE_ORG,
    pull,
    rec,
    record_ids_in,
)

pytestmark = pytest.mark.unit


def test_list_sorts_by_name_ignoring_case():
    raw = pull()
    raw["organizations"].append(rec("recOrgB0000000001", name="Bees"))
    raw["services"].append(
        rec("recBees0000000001", name="Hive", organizations=["recOrgB0000000001"])
    )
    published = select(Dataset.from_pull(raw))

    organizations = list_organizations(published)

    assert [o.name for o in organizations] == ["Bees", "org A"]
    assert organizations[1].website == "https://org.example.org"


def test_detail(dataset: Dataset, published: Published):
    organization = published.organizations[ORG]

    out = organization_detail(organization, dataset)

    assert out.id == hsds_id("organizations", ORG)
    assert out.website == "https://org.example.org"
    assert out.phones is not None
    assert [p.id for p in out.phones] == [hsds_id("phones", PHONE_ORG)]
    assert out.locations is not None
    [location] = out.locations
    assert location.id == hsds_id("locations", HALL)
    assert location.addresses is not None
    assert [a.id for a in location.addresses] == [hsds_id("addresses", ADDRESS)]
    assert record_ids_in(out.model_dump()) == []
