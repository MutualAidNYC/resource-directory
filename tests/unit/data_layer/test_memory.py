import pytest
from pydantic import BaseModel

from data_layer.data import InMemoryData

pytestmark = pytest.mark.unit


class Thing(BaseModel):
    id: str
    name: str
    status: str | None = None


RECORDS = [
    {"id": "rec1", "fields": {"name": "one", "status": "Published"}},
    {"id": "rec2", "fields": {"name": "two"}},
    {"id": "rec3", "fields": {"name": "three", "status": "Published", "unused": 1}},
]


def test_get_bulk_order():
    t = InMemoryData.from_records(Thing, RECORDS)

    assert [r.id for r in t.get_bulk(["rec3", "recNope", "rec1"])] == ["rec3", "rec1"]


def test_skips_invalid_records():
    records = RECORDS + [{"id": "recBad", "fields": {"status": "private@example.com"}}]

    t = InMemoryData.from_records(Thing, records)

    assert t.get("recBad") is None
    assert len(t.data) == 3
    assert t.skipped == [("recBad", "name: missing")]


def test_skip_reason_hides_values():
    records = [{"id": "recBad", "fields": {"name": ["private@example.com"]}}]

    t = InMemoryData.from_records(Thing, records)

    assert "private@example.com" not in t.skipped[0][1]
