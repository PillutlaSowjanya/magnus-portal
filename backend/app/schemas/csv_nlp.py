from pydantic import BaseModel, Field


class NLPQueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=300)


class ParsedFilterResponse(BaseModel):
    raw_query: str
    search: str | None = None
    status: str | None = None
    employment_type: str | None = None
    department_name: str | None = None
    department_id: str | None = None
    country: str | None = None
    skill: str | None = None
    city: str | None = None
    explanation: list[str] = Field(default_factory=list)


class CSVImportRowError(BaseModel):
    row_number: int
    email: str | None = None
    error: str


class CSVImportReport(BaseModel):
    total_rows: int
    imported_count: int
    skipped_count: int
    errors: list[CSVImportRowError]
