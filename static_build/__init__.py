"""The static build: the API files, the Worker's data, their checks and the reports.

`build_dataset.py` uses these modules to build from one Airtable pull, except
`fetch_schemas`, which is run on its own to update the vendored schemas. Every id
in the output is a public HSDS id (data_layer/ids.py), never an Airtable record id.
The HSDS version it follows is models.hsds.HSDS_VERSION.
"""
