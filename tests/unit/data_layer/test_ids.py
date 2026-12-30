import dataclasses

import pytest

from data_layer.dataset import Dataset
from data_layer.ids import TABLES, attribute_id, hsds_id

pytestmark = pytest.mark.unit


# Pinned outputs: if these fail, published ids and URLs have changed.


def test_hsds_id_is_stable():
    assert hsds_id("services", "recTa2S4B7dP40wEc") == "35e4e3db-4329-5e42-9c94-c89928210ecc"


def test_attribute_id_is_stable():
    attribute = attribute_id("recTa2S4B7dP40wEc", "recAAAAAAAAAAAAAA")
    assert attribute == "fb353054-0a82-526d-8dae-c91865e9d407"


def test_every_table_the_build_reads_has_ids():
    assert TABLES == {f.name for f in dataclasses.fields(Dataset)}


@pytest.mark.parametrize("table", ["", "service"])
def test_hsds_id_rejects_unknown_table(table: str):
    with pytest.raises(ValueError, match="unknown table"):
        hsds_id(table, "recAAAAAAAAAAAAAA")  # type: ignore[arg-type]


def test_hsds_id_rejects_empty_record_id():
    with pytest.raises(ValueError, match="record_id"):
        hsds_id("services", "")


@pytest.mark.parametrize("service,term", [("", "rec1"), ("rec1", "")])
def test_attribute_id_rejects_empty(service: str, term: str):
    with pytest.raises(ValueError):
        attribute_id(service, term)
