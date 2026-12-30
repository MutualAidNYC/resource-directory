import dataclasses
from typing import Any

import pytest

from data_layer.ids import hsds_id
from static_build.report import PartialLocation, Report, build_report, render
from static_build.schema import SchemaProblem
from tests.unit.application_layer.sample_pull import (
    ADDRESS,
    FRIDGE,
    HALL,
    HOTLINE,
    ORPHAN,
    SAL_FRIDGE,
    edit,
    pull,
)
from tests.unit.static_build.sample_build import Pull, build

pytestmark = pytest.mark.unit


def report_for(
    raw: Pull,
    schema_problems: list[SchemaProblem] | None = None,
    require_service_area: bool = True,
) -> Report:
    dataset, published, files = build(raw)
    return build_report(
        pull_seconds=1.0,
        tables=raw,
        dataset=dataset,
        published=published,
        files=files,
        schema_problems=schema_problems or [],
        require_service_area=require_service_area,
    )


def test_report_lists_what_needs_fixing():
    report = report_for(pull())

    assert report.pulled["services"] == 3
    assert report.written == {
        "services": 3,
        "organizations": 1,
        "service_at_locations": 1,  # the hotline's links no location, so it isn't written
        "taxonomies": 2,
        "taxonomy_terms": 2,
    }
    assert report.without_organization == [ORPHAN]
    assert report.without_service_area == [HOTLINE, ORPHAN]  # the fridge has two
    assert report.partial_locations == []
    assert report.shared_service_at_locations == {}
    assert report.service_names == {HOTLINE: "Hotline", ORPHAN: "Orphan"}


def test_service_areas_are_checked_only_when_required():
    title = "Published services with no service area"
    report = report_for(pull(), require_service_area=False)

    assert f"{title}: 2" in render(report_for(pull()))
    assert title not in render(report)
    assert report.service_names == {ORPHAN: "Orphan"}  # named for its missing organization


@pytest.mark.parametrize(
    "fields,missing",
    [
        ({"latitude": None, "longitude": None}, "coordinates"),
        ({"addresses": []}, "address"),
        ({"latitude": None, "longitude": None, "addresses": []}, "coordinates or address"),
    ],
)
def test_incomplete_location_is_reported(fields: dict[str, Any], missing: str):
    raw = pull()
    edit(raw, HALL, **fields)

    report = report_for(raw)

    assert report.partial_locations == [PartialLocation(FRIDGE, HALL, missing)]
    assert f"location {HALL} has no {missing} (service {FRIDGE}" in render(report)


def test_service_at_location_shared_by_services_is_reported_once():
    raw = pull()
    edit(raw, HOTLINE, service_at_locations=[SAL_FRIDGE])

    report = report_for(raw)

    assert report.shared_service_at_locations == {SAL_FRIDGE: [FRIDGE, HOTLINE]}
    assert report.written["service_at_locations"] == 1
    line = f"service_at_location {SAL_FRIDGE} (services {FRIDGE}, Fridge, {HOTLINE}, Hotline)"
    assert line in render(report)


def test_rendered_report_names_records_but_no_contact_details():
    text = render(report_for(pull()))

    assert f"{ORPHAN} (Orphan)" in text
    assert f"{HOTLINE} (Hotline)" in text
    for contact_detail in ("fridge@example.org", "555-0100", "555-0200", "1 Main St"):
        assert contact_detail not in text


def test_schema_problems_name_the_airtable_record_to_fix():
    address = hsds_id("addresses", ADDRESS)
    problems = [
        SchemaProblem(address, "in Community Hall", "missing postal_code"),
        SchemaProblem("not-an-airtable-record", "", "link_type breaks the HSDS rule type: string"),
    ]

    text = render(report_for(pull(), problems))

    assert "Problems to fix in Airtable (HSDS" in text
    assert "rules, not fatal): 2" in text
    assert f"  addresses {ADDRESS} (in Community Hall): missing postal_code" in text
    # Something with no Airtable record of its own (an attribute) keeps its public id.
    assert "  record not-an-airtable-record: link_type breaks" in text


def test_schema_check_that_did_not_run_says_why():
    report = dataclasses.replace(report_for(pull()), schema_note="No HSDS schemas.")

    assert "not checked. No HSDS schemas." in render(report)
