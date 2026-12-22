"""Categories as HSDS taxonomy terms and attributes.

Services link to their terms, and each term to its taxonomy. Every linked term that
belongs to a taxonomy is published as an HSDS attribute. A term in no taxonomy isn't a
category (e.g. a "not listed" placeholder), so it's never published.

Only terms used by published services are published. The site groups them by taxonomy
(frontend/src/site.config.ts).
"""

from __future__ import annotations

from dataclasses import dataclass

from application_layer.publish import Published
from data_layer.dataset import Dataset
from data_layer.ids import attribute_id, hsds_id
from models.airtable import ServiceResponse, TaxonomyResponse, TaxonomyTermResponse
from models.hsds import Attribute, Taxonomy, TaxonomyTerm


@dataclass(frozen=True)
class Terms:
    """The taxonomy terms that belong to a taxonomy, in pull order."""

    by_id: dict[str, TaxonomyTermResponse]  # record id → term
    taxonomies: dict[str, TaxonomyResponse]  # record id → taxonomy

    @classmethod
    def from_dataset(cls, dataset: Dataset) -> Terms:
        taxonomies = {t.id: t for t in dataset.taxonomies.all()}
        by_id = {t.id: t for t in dataset.taxonomy_terms.all() if t.taxonomy_id in taxonomies}
        return cls(by_id, taxonomies)

    def of(self, service: ServiceResponse) -> list[TaxonomyTermResponse]:
        """The service's terms, in link order, each once."""
        linked = dict.fromkeys(service.taxonomy_terms or [])
        return [self.by_id[i] for i in linked if i in self.by_id]


def service_attributes(service: ServiceResponse, terms: Terms) -> list[Attribute]:
    """HSDS attributes linking the service to its terms."""
    return [
        Attribute(
            id=attribute_id(service.id, term.id),
            link_id=hsds_id("services", service.id),
            link_entity="service",
            taxonomy_term_id=hsds_id("taxonomy_terms", term.id),
        )
        for term in terms.of(service)
    ]


def list_taxonomy_terms(published: Published, terms: Terms) -> list[TaxonomyTerm]:
    """Terms used by at least one published service, in pull order."""
    used = {t.id for s in published.services for t in terms.of(s)}
    out: list[TaxonomyTerm] = []
    for term in terms.by_id.values():
        if term.id not in used:
            continue
        taxonomy = terms.taxonomies[term.taxonomy_id or ""]
        out.append(
            TaxonomyTerm(
                id=hsds_id("taxonomy_terms", term.id),
                name=term.name,
                description=term.description,
                taxonomy=taxonomy.name,
                taxonomy_id=hsds_id("taxonomies", taxonomy.id),
                taxonomy_detail=_taxonomy(taxonomy),
            )
        )
    return out


def list_taxonomies(published: Published, terms: Terms) -> list[Taxonomy]:
    """Taxonomies with at least one published term."""
    used = {t.taxonomy_id for s in published.services for t in terms.of(s)}
    return [_taxonomy(t) for t in terms.taxonomies.values() if t.id in used]


def _taxonomy(taxonomy: TaxonomyResponse) -> Taxonomy:
    return Taxonomy(
        id=hsds_id("taxonomies", taxonomy.id),
        name=taxonomy.name,
        description=taxonomy.description,
    )
