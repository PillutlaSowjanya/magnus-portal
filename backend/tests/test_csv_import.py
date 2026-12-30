from httpx import AsyncClient

from app.models import Department, JobRole, User
from tests.conftest import login_as


async def test_csv_import_and_export(
    client: AsyncClient,
    admin_user: User,
    sample_org: tuple[Department, JobRole],
) -> None:
    await login_as(client, admin_user.email, "Admin@12345")

    csv_content = (
        "first_name,last_name,email,mobile,department,role,status,employment_type,country,city,hire_date,salary,skills\n"
        "Priya,Nair,priya@example.com,+91-9999900001,Engineering,Software Engineer,active,full_time,India,Bengaluru,2026-03-01,115000,\"React,TypeScript\"\n"
        "Bad,Row,,+91-9999900002,Engineering,Software Engineer,active,full_time,India,Delhi,2026-03-02,90000,SQL\n"
        "Dup,Email,priya@example.com,+91-9999900003,Engineering,Software Engineer,active,full_time,India,Pune,2026-03-03,95000,Python\n"
    )

    resp = await client.post(
        "/api/v1/employees/import",
        files={"file": ("employees.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert resp.status_code == 200, resp.text
    report = resp.json()
    assert report["total_rows"] == 3
    assert report["imported_count"] == 1
    assert report["skipped_count"] == 2
    assert len(report["errors"]) == 2

    export = await client.get("/api/v1/employees/export")
    assert export.status_code == 200
    assert "text/csv" in export.headers["content-type"]
    assert "priya@example.com" in export.text
