import dataclasses
from typing import get_args, get_type_hints

import pytest

from data_layer.airtable_config import DEFAULT_PATH, load_config
from data_layer.dataset import Dataset

pytestmark = pytest.mark.unit


def test_table_names_match_airtable_toml():
    # Public ids use these names (hsds_id), so they must be the config's section keys.
    assert {f.name for f in dataclasses.fields(Dataset)} == set(load_config(DEFAULT_PATH).tables)


@pytest.mark.parametrize("table", [f.name for f in dataclasses.fields(Dataset)])
def test_model_fields_match_airtable_toml(table: str):
    # A field the model doesn't define is pulled, then silently dropped.
    model = get_args(get_type_hints(Dataset)[table])[0]
    read = {
        f.validation_alias if isinstance(f.validation_alias, str) else name
        for name, f in model.model_fields.items()
        if name != "id"
    }
    assert read == set(load_config(DEFAULT_PATH).tables[table].fields)


def test_missing_tables_are_empty():
    dataset = Dataset.from_pull({"services": []})

    assert dataset.languages.all() == []
    assert dataset.taxonomy_terms.get("recAnything000001") is None


def test_empty_multi_select_is_none():
    dataset = Dataset.from_pull(
        {"addresses": [{"id": "recAddress0000001", "fields": {"address_type": []}}]}
    )

    address = dataset.addresses.get("recAddress0000001")
    assert address is not None and address.address_type is None


def test_skipped_records_by_table():
    dataset = Dataset.from_pull({"services": [{"id": "recNoName00000001", "fields": {}}]})

    assert dataset.skipped() == {"services": [("recNoName00000001", "name: missing")]}
