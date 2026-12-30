from typing import get_args, get_type_hints

import pytest

from data_layer.airtable_config import load_config
from data_layer.dataset import Dataset

pytestmark = pytest.mark.unit


def test_airtable_toml_lists_only_what_the_build_reads():
    # Anything else is pulled, then silently dropped. Leaving tables and fields out is fine.
    models = get_type_hints(Dataset)
    tables = load_config().tables
    assert tables.keys() <= models.keys()
    for name, table in tables.items():
        model = get_args(models[name])[0]
        read = {
            f.validation_alias if isinstance(f.validation_alias, str) else field
            for field, f in model.model_fields.items()
            if field != "id"
        }
        assert set(table.fields) <= read, name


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
