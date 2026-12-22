from pathlib import Path

import pytest

from static_build.api_config import ApiConfig, load_api_config
from tests.unit.application_layer.sample_pull import pull
from tests.unit.static_build.sample_build import API_CONFIG, files_for

pytestmark = pytest.mark.unit


def test_shipped_settings_load():
    assert load_api_config().title


def test_openapi_info_has_the_configured_title_contact_and_license():
    info = files_for(pull())["api/openapi.json"].data["info"]

    assert info["title"] == "Sample API"
    assert info["contact"] == {"name": "Sample Org", "url": "https://sample.example.org"}
    assert info["license"] == {"name": "Sample License", "url": "https://license.example.org"}
    assert info["version"] and info["description"]  # the API's own, kept


def test_license_is_optional():
    api_config = ApiConfig.model_validate(API_CONFIG.model_dump(exclude={"license"}))

    assert "license" not in api_config.openapi_info()


def test_misspelled_setting_fails(tmp_path: Path):
    path = tmp_path / "api.toml"
    path.write_text('titel = "Sample API"\n', encoding="utf-8")

    with pytest.raises(ValueError, match="titel"):
        load_api_config(path)
