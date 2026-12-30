from httpx import AsyncClient

from app.models import User


async def test_health_check(client: AsyncClient) -> None:
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


async def test_register_login_refresh_rotation_and_logout(client: AsyncClient) -> None:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "newuser@example.com",
            "full_name": "New Portal User",
            "password": "StrongPassword!1",
        },
    )
    assert reg.status_code == 201, reg.text
    body = reg.json()
    assert "hashed_password" not in body["user"]
    assert "magnus_access_token" in reg.cookies
    assert "magnus_refresh_token" in reg.cookies
    old_refresh = body["refresh_token"]

    # Rotate refresh token
    ref = await client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert ref.status_code == 200, ref.text
    new_refresh = ref.json()["refresh_token"]
    assert new_refresh != old_refresh

    # Old refresh token must be rejected after rotation
    reused = await client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert reused.status_code == 401

    # Bearer token works
    me = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {ref.json()['access_token']}"}
    )
    assert me.status_code == 200
    assert me.json()["email"] == "newuser@example.com"

    # Logout clears cookies and revokes refresh token
    out = await client.post("/api/v1/auth/logout")
    assert out.status_code == 200
    reused_new = await client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
    assert reused_new.status_code == 401


async def test_admin_login_enforces_admin_role(
    client: AsyncClient,
    admin_user: User,
    employee_user: User,
) -> None:
    denied = await client.post(
        "/api/v1/auth/admin/login",
        json={"email": employee_user.email, "password": "Member@12345"},
    )
    assert denied.status_code == 403

    allowed = await client.post(
        "/api/v1/auth/admin/login",
        json={"email": admin_user.email, "password": "Admin@12345"},
    )
    assert allowed.status_code == 200
    assert allowed.json()["user"]["role"] == "admin"


async def test_forgot_and_reset_password_flow(client: AsyncClient, employee_user: User) -> None:
    forgot = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": employee_user.email},
    )
    assert forgot.status_code == 200
    dev_token = forgot.json()["dev_reset_token"]
    assert dev_token is not None

    reset = await client.post(
        "/api/v1/auth/reset-password",
        json={"token": dev_token, "new_password": "BrandNewPassword!9"},
    )
    assert reset.status_code == 200

    # Token cannot be reused
    reuse = await client.post(
        "/api/v1/auth/reset-password",
        json={"token": dev_token, "new_password": "AnotherPassword!9"},
    )
    assert reuse.status_code == 401

    # Old password fails, new password succeeds
    old_login = await client.post(
        "/api/v1/auth/login",
        json={"email": employee_user.email, "password": "Member@12345"},
    )
    assert old_login.status_code == 401

    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": employee_user.email, "password": "BrandNewPassword!9"},
    )
    assert new_login.status_code == 200
