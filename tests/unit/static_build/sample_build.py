"""The static build run on the application_layer sample pull."""

from typing import Any

from application_layer.map import map_data
from application_layer.publish import Published, select
from application_layer.taxonomies import Terms
from data_layer.dataset import Dataset
from static_build.api_config import ApiConfig, License, Publisher
from static_build.files import ApiFile, api_files
from static_build.records import Records
from static_build.worker_data import worker_data
from tests.unit.application_layer.sample_pull import COMMUNITY, FOOD, SENIORS, edit, pull

BUILT_AT = "2026-10-10T00:00:00+00:00"

API_CONFIG = ApiConfig(
    title="Sample API",
    description="A sample directory.",
    publisher=Publisher(name="Sample Org", website="https://sample.example.org"),
    license=License(name="Sample License", url="https://license.example.org"),
)

Pull = dict[str, list[dict[str, Any]]]


def build(raw: Pull) -> tuple[Dataset, Published, list[ApiFile]]:
    dataset, published, _terms, records = _records(raw)
    return dataset, published, api_files(records, BUILT_AT, API_CONFIG)


def files_for(raw: Pull) -> dict[str, ApiFile]:
    """The build's files by path."""
    _dataset, _published, files = build(raw)
    return {f.path: f for f in files}


def worker_data_for(raw: Pull) -> dict[str, Any]:
    """What the build writes to worker-data/data.json."""
    dataset, published, terms, records = _records(raw)
    return worker_data(records, published, terms, map_data(dataset, published), API_CONFIG)


def _records(raw: Pull) -> tuple[Dataset, Published, Terms, Records]:
    dataset = Dataset.from_pull(raw)
    published = select(dataset)
    terms = Terms.from_dataset(dataset)
    return dataset, published, terms, Records.build(dataset, published, terms)


def complete_pull() -> Pull:
    """The sample with the descriptions HSDS requires (it leaves some out on purpose)."""
    raw = pull()
    edit(raw, COMMUNITY, description="Who a resource is for")
    edit(raw, FOOD, description="Food")
    edit(raw, SENIORS, description="Older neighbors")
    return raw


def nulls_in(value: object, path: str = "$") -> list[str]:
    """JSON paths of every null in a dumped output (must be none)."""
    if value is None:
        return [path]
    if isinstance(value, dict):
        return [p for k, v in value.items() for p in nulls_in(v, f"{path}.{k}")]
    if isinstance(value, list):
        return [p for i, v in enumerate(value) for p in nulls_in(v, f"{path}[{i}]")]
    return []
