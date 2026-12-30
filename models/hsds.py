"""
The HSDS objects the API publishes (Human Services Data Specification).

Each model has only the fields the build sets; the schemas in schemas/hsds/ list
the rest. Fields without a value are left out of the output, not written as null
(`dump` in static_build/files.py): HSDS doesn't allow null.
See: https://docs.openreferral.org/en/latest/hsds/schema_reference.html
See: https://openreferraluk.org/developers/compliance
"""

from pydantic import BaseModel

# The version of HSDS that the API's data follows. The build records it in
# download.json and checks its files against this version's schemas in
# schemas/hsds/<version>/. To move to a new version, see schemas/hsds/README.md.
HSDS_VERSION = "3.3.1"


# ============================================================================
# Supporting Objects
# ============================================================================


class Phone(BaseModel):
    """Phone number details."""

    id: str
    number: str


class Address(BaseModel):
    """Address details."""

    id: str
    address_1: str | None = None
    address_2: str | None = None
    city: str | None = None
    state_province: str | None = None
    postal_code: str | None = None
    country: str | None = None
    address_type: str | None = None


class Language(BaseModel):
    """Language availability."""

    id: str
    name: str | None = None
    code: str | None = None


class ServiceArea(BaseModel):
    """Who a service is for (e.g. a borough), not where it is."""

    id: str
    name: str


class Attribute(BaseModel):
    """Links a record (here: a service) to a taxonomy term."""

    id: str
    link_id: str  # id of the linked record
    taxonomy_term_id: str
    link_entity: str  # table of the linked record, e.g. "service"


# ============================================================================
# Taxonomy Objects
# ============================================================================


class Taxonomy(BaseModel):
    """Taxonomy classification system."""

    id: str
    name: str
    description: str | None = None


class TaxonomyTerm(BaseModel):
    """Term within a taxonomy."""

    id: str
    name: str
    description: str | None = None
    taxonomy: str | None = None
    taxonomy_id: str | None = None
    taxonomy_detail: Taxonomy | None = None


# ============================================================================
# Core Objects
# ============================================================================


class Location(BaseModel):
    """Location where services are provided."""

    id: str
    location_type: str | None = None
    name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    addresses: list[Address] | None = None


class OrganizationSummary(BaseModel):
    """Minimal organization info for embedding."""

    id: str
    name: str
    description: str | None = None
    email: str | None = None
    website: str | None = None


class Organization(OrganizationSummary):
    """Full organization details: the summary's fields, then these."""

    phones: list[Phone] | None = None
    locations: list[Location] | None = None


class ServiceAtLocation(BaseModel):
    """Link between a service and a location."""

    id: str
    service_id: str | None = None
    location_id: str | None = None
    location: Location | None = None


class ServiceSummary(BaseModel):
    """Minimal service info for list views."""

    id: str
    organization_id: str | None  # None only if its organization isn't published
    name: str
    status: str  # Required by HSDS; services.py sets it
    description: str | None = None
    url: str | None = None
    email: str | None = None
    assured_date: str | None = None


class Service(ServiceSummary):
    """Full service details: the summary's fields, then its related objects."""

    phones: list[Phone] | None = None
    service_at_locations: list[ServiceAtLocation] | None = None
    languages: list[Language] | None = None
    service_areas: list[ServiceArea] | None = None
    attributes: list[Attribute] | None = None  # taxonomy terms (categories)
