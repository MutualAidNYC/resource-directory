from pathlib import Path

import pytest

from data_layer.airtable_config import AirtableConfigError, load_config, parse_config

pytestmark = pytest.mark.unit


# Mutual Aid NYC's airtable.toml. The filters decide what's published: change them in both places.


@pytest.mark.parametrize(
    "field", ["Submitter: Email", "assured_email", "Notes", "[INT] MANYC Notes"]
)
def test_shipped_skips_private_fields(field: str):
    config = load_config()
    assert all(field not in t.fields for t in config.tables.values())


def test_shipped_services_filter_on_status():
    # The publish guard: the build publishes every service it pulls.
    config = load_config()
    assert config.tables["services"].filter == "{status} = 'Published'"


def test_shipped_organizations_filter_on_publish_status():
    config = load_config()
    assert config.tables["organizations"].filter == (
        "AND({Publish Status} != '', {Publish Status} != 'Do Not Publish')"
    )


# Loading


def test_malformed_toml(tmp_path: Path):
    path = tmp_path / "bad.toml"
    path.write_text("[tables.languages\n")
    with pytest.raises(AirtableConfigError, match="bad.toml"):
        load_config(path)


# Table settings


@pytest.mark.parametrize(
    "raw,message",
    [
        ({"tables": {"services": {"fields": ["name", "name"]}}}, "listed twice: name"),
        ({"tables": {"services": {"fields": ["name", " "]}}}, "can't be blank"),
        ({"tables": {"services": {"fields": ["name"], "filter": " "}}}, "Airtable formula"),
        ({"tables": {"services": {"fields": ["name"], "name": "x"}}}, "name from the section key"),
    ],
)
def test_rejects_bad_settings(raw: dict, message: str):
    with pytest.raises(AirtableConfigError, match=message):
        parse_config(raw)


def test_error_names_the_file(tmp_path: Path):
    path = tmp_path / "mine.toml"
    path.write_text('[tables.languages]\nfields = ["name"]\nfilters = "x"\n')
    with pytest.raises(AirtableConfigError, match=r"mine.toml: \[tables.languages\] filters"):
        load_config(path)
