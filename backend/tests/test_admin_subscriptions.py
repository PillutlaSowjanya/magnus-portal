from httpx import AsyncClient

from app.models import User
from tests.conftest import login_as


async def test_subscriptions_and_admin_rbac(
    client: AsyncClient,
    admin_user: User,
    employee_user: User,
) -> None:
    # Regular employee can view/change subscription plan, but CANNOT hit /admin/*
    await login_as(client, employee_user.email, "Member@12345")
    plans = await client.get("/api/v1/subscriptions/plans")
    assert plans.status_code == 200
    assert len(plans.json()) == 2

    current = await client.get("/api/v1/subscriptions/current")
    assert current.status_code == 200
    assert current.json()["plan"]["code"] == "free"

    upgraded = await client.post("/api/v1/subscriptions/change", json={"plan_code": "pro"})
    assert upgraded.status_code == 200
    assert upgraded.json()["plan"]["code"] == "pro"
    assert upgraded.json()["plan"]["csv_import_enabled"] is True

    assert (await client.get("/api/v1/admin/users")).status_code == 403
    assert (await client.get("/api/v1/admin/audit-logs")).status_code == 403
    assert (await client.get("/api/v1/admin/stats")).status_code == 403

    # Admin can inspect stats, audit logs, and update users
    await login_as(client, admin_user.email, "Admin@12345")
    stats = await client.get("/api/v1/admin/stats")
    assert stats.status_code == 200
    assert stats.json()["total_users"] == 2

    logs = await client.get("/api/v1/admin/audit-logs")
    assert logs.status_code == 200
    assert logs.json()["total"] >= 2

    promoted = await client.patch(
        f"/api/v1/admin/users/{employee_user.id}",
        json={"role": "hr"},
    )
    assert promoted.status_code == 200
    assert promoted.json()["role"] == "hr"

    # Admin cannot deactivate themselves
    self_deact = await client.patch(
        f"/api/v1/admin/users/{admin_user.id}",
        json={"is_active": False},
    )
    assert self_deact.status_code == 400
