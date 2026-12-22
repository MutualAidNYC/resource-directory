"""What the API says about this deployment (api.toml): title, publisher, license."""

from __future__ import annotations

import tomllib
from pathlib import Path
from typing import Any

from pydantic import BaseModel, ConfigDict

from data_layer.airtable_config import REPO_ROOT

DEFAULT_PATH = REPO_ROOT / "api.toml"
STRICT = ConfigDict(frozen=True, extra="forbid")  # a misspelled setting fails the build


class Publisher(BaseModel):
    model_config = STRICT

    name: str
    website: str


class License(BaseModel):
    model_config = STRICT

    name: str
    url: str


class ApiConfig(BaseModel):
    model_config = STRICT

    title: str
    description: str
    publisher: Publisher
    license: License | None = None

    def api_info(self) -> dict[str, Any]:
        """Its part of the `/api` response."""
        return {"description": self.description, "publisher": self.publisher.model_dump()}

    def openapi_info(self) -> dict[str, Any]:
        """Its part of the OpenAPI description's `info`."""
        info: dict[str, Any] = {
            "title": self.title,
            "contact": {"name": self.publisher.name, "url": self.publisher.website},
        }
        if self.license:
            info["license"] = self.license.model_dump()
        return info


def load_api_config(path: Path = DEFAULT_PATH) -> ApiConfig:
    """Raises ValueError (TOMLDecodeError and ValidationError are) or OSError."""
    return ApiConfig.model_validate(tomllib.loads(path.read_text(encoding="utf-8")))
