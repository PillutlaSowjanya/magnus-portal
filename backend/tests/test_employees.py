from httpx import AsyncClient

from app.models import Department, JobRole, User
from tests.conftest import login_as


async def test_employee_crud_skills_nlp_filter_and_analytics(
    client: AsyncClient,
    admin_user: User,
    sample_org: tuple[Department, JobRole],
) -> None:
    dept, role = sample_org
    await login_as(client, admin_user.email, "Admin@12345")

    create_resp = await client.post(
        "/api/v1/employees",
        json={
            "first_name": "Aarav",
            "last_name": "Sharma",
            "email": "aarav@example.com",
            "mobile": "+91-9876543210",
            "gender": "male",
            "country": "India",
            "city": "Hyderabad",
            "status": "active",
            "employment_type": "full_time",
            "hire_date": "2026-01-15",
            "salary": "125000.00",
            "skills": ["Python", "FastAPI", "python", "React"],
            "department_id": str(dept.id),
            "role_id": str(role.id),
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    emp = create_resp.json()
    assert emp["employee_code"] == "EMP-0001"
    assert emp["skills"] == ["FastAPI", "Python", "React"]

    # NLP filter parser
    nlp = await client.post(
        "/api/v1/employees/parse-query",
        json={"query": "active engineers in Hyderabad with Python"},
    )
    assert nlp.status_code == 200
    parsed = nlp.json()
    assert parsed["status"] == "active"
    assert parsed["department_name"] == "Engineering"
    assert parsed["city"] == "Hyderabad"
    assert parsed["skill"] == "Python"

    # Filter using parsed params
    filtered = await client.get(
        "/api/v1/employees",
        params={"status": "active", "city": "Hyderabad", "skill": "Python"},
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    # Analytics summary includes skill distribution and recent audit activity
    summary = await client.get("/api/v1/analytics/summary")
    assert summary.status_code == 200
    data = summary.json()
    assert data["total_employees"] == 1
    assert data["total_skills"] == 3
    assert any(item["skill"] == "Python" for item in data["top_skills"])
    assert len(data["recent_activity"]) >= 1

    # Update & delete
    upd = await client.patch(
        f"/api/v1/employees/{emp['id']}",
        json={"skills": ["Python", "PostgreSQL"], "status": "onboarding"},
    )
    assert upd.status_code == 200
    assert upd.json()["skills"] == ["PostgreSQL", "Python"]

    delete_resp = await client.delete(f"/api/v1/employees/{emp['id']}")
    assert delete_resp.status_code == 204
    assert (await client.get(f"/api/v1/employees/{emp['id']}")).status_code == 404

    # Soft-deleted record visible when include_deleted=true, and can be restored
    with_deleted = await client.get("/api/v1/employees", params={"include_deleted": True})
    assert with_deleted.status_code == 200
    assert with_deleted.json()["total"] == 1
    assert with_deleted.json()["items"][0]["deleted_at"] is not None

    restored = await client.post(f"/api/v1/employees/{emp['id']}/restore")
    assert restored.status_code == 200
    assert restored.json()["deleted_at"] is None
    assert (await client.get(f"/api/v1/employees/{emp['id']}")).status_code == 200

    # Dashboard alias endpoint also works
    dash = await client.get("/api/v1/dashboard/summary")
    assert dash.status_code == 200
    assert dash.json()["total_employees"] == 1
