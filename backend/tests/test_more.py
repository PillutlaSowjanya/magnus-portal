from httpx import AsyncClient

from app.models import User
from tests.conftest import login_as

# Minimal valid 1x1 PNG bytes
TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0"
    b"\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82"
)


async def test_more_modules_autocomplete_and_image_upload(
    client: AsyncClient,
    admin_user: User,
) -> None:
    await login_as(client, admin_user.email, "Admin@12345")

    # Module catalog
    mods = await client.get("/api/v1/more/modules")
    assert mods.status_code == 200
    assert len(mods.json()) == 11

    # Seed an employee so autocomplete returns real results
    await client.post(
        "/api/v1/employees",
        json={
            "first_name": "Elena",
            "last_name": "Rostova",
            "email": "elena@example.com",
            "mobile": "+44-20-5550-0100",
            "country": "United Kingdom",
            "city": "London",
            "hire_date": "2026-04-01",
            "skills": ["Playwright", "Python"],
        },
    )

    ac = await client.get("/api/v1/more/autocomplete", params={"q": "lon"})
    assert ac.status_code == 200
    assert any(item["value"] == "London" for item in ac.json())

    # Upload image
    up = await client.post(
        "/api/v1/more/images",
        files={"file": ("tiny.png", TINY_PNG, "image/png")},
        data={"caption": "Smoke test pixel"},
    )
    assert up.status_code == 201, up.text
    meta = up.json()
    assert meta["caption"] == "Smoke test pixel"

    # Reject non-image upload
    bad = await client.post(
        "/api/v1/more/images",
        files={"file": ("evil.txt", b"hello", "text/plain")},
    )
    assert bad.status_code == 400

    # Serve image bytes
    img = await client.get(meta["url"])
    assert img.status_code == 200
    assert img.headers["content-type"] == "image/png"
    assert img.content == TINY_PNG

    # Delete image
    deleted = await client.delete(f"/api/v1/more/images/{meta['id']}")
    assert deleted.status_code == 204
    assert (await client.get("/api/v1/more/images")).json() == []
