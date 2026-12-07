def _login_admin(client):
    res = client.post(
        "/api/v1/auth/login",
        json={"identifier": "owner_test", "password": "TestOwnerPass#2026"},
    )
    assert res.status_code == 200
    assert res.json()["authenticated"] is True
    csrf = client.cookies.get("portfolio_csrf_token")
    assert csrf
    return {"X-CSRF-Token": csrf}


def test_public_bundle_and_seeded_data(client):
    res = client.get("/api/v1/public/bundle")
    assert res.status_code == 200
    data = res.json()
    assert data["profile"]["full_name"] == "Muthupandi C"
    assert data["stats"]["projects_count"] == 4
    assert data["stats"]["internships_count"] == 2
    assert data["stats"]["certificates_count"] == 5
    assert data["stats"]["achievements_count"] == 1


def test_admin_endpoints_block_unauthenticated_visitors(client):
    assert client.get("/api/v1/admin/overview").status_code == 401
    assert client.post("/api/v1/admin/skills", json={"name": "Go", "category": "Programming Languages"}).status_code == 401
    assert client.put("/api/v1/admin/contact-info", json={
        "email": "attacker@evil.com",
        "phone": "12345",
        "location": "Nowhere",
    }).status_code == 401
    assert client.delete("/api/v1/admin/projects/1").status_code == 401


def test_csrf_required_on_admin_mutations(client):
    headers = _login_admin(client)
    # Missing CSRF header must return 403
    no_csrf = client.post(
        "/api/v1/admin/skills",
        json={"name": "Docker", "category": "Tools and Platforms"},
    )
    assert no_csrf.status_code == 403

    # With valid CSRF header succeeds
    ok = client.post(
        "/api/v1/admin/skills",
        json={"name": "Docker", "category": "Tools and Platforms"},
        headers=headers,
    )
    assert ok.status_code == 201
    skill_id = ok.json()["id"]

    # Clean up
    del_res = client.delete(f"/api/v1/admin/skills/{skill_id}", headers=headers)
    assert del_res.status_code == 204


def test_draft_project_hidden_from_public_and_visible_in_admin_preview(client):
    headers = _login_admin(client)
    draft_res = client.post(
        "/api/v1/admin/projects",
        json={
            "title": "Unpublished Stealth Project",
            "short_description": "This is a draft project awaiting review.",
            "full_description": "Detailed architectural overview of the draft project.",
            "technologies": ["FastAPI", "React.js"],
            "category": "Full-Stack Web",
            "is_featured": False,
            "is_published": False,
        },
        headers=headers,
    )
    assert draft_res.status_code == 201
    slug = draft_res.json()["slug"]
    project_id = draft_res.json()["id"]

    # Admin preview sees the draft
    preview_res = client.get("/api/v1/public/projects?preview=true")
    assert any(p["slug"] == slug for p in preview_res.json())

    # Logout and verify public visitor cannot see draft even with ?preview=true
    client.post("/api/v1/auth/logout")
    anon_preview = client.get("/api/v1/public/projects?preview=true")
    assert all(p["slug"] != slug for p in anon_preview.json())
    assert client.get(f"/api/v1/public/projects/{slug}").status_code == 404

    # Re-login and clean up
    headers = _login_admin(client)
    assert client.delete(f"/api/v1/admin/projects/{project_id}", headers=headers).status_code == 204


def test_contact_form_validation_and_spam_protection(client):
    # Honeypot populated -> rejected
    spam = client.post(
        "/api/v1/public/contact",
        json={
            "name": "Bot",
            "email": "bot@example.com",
            "subject": "Buy crypto",
            "message": "Spam message content that is long enough.",
            "website_honeypot": "http://spam.example.com",
            "form_elapsed_ms": 5000,
        },
    )
    assert spam.status_code == 400

    # Valid submission
    ok = client.post(
        "/api/v1/public/contact",
        json={
            "name": "Recruiter Jane",
            "email": "jane@techcorp.com",
            "subject": "Software Developer Interview",
            "message": "Hi Muthupandi, we loved your Cyber Digital Twin project and would like to chat!",
            "website_honeypot": "",
            "form_elapsed_ms": 4200,
        },
    )
    assert ok.status_code == 201


def test_upload_rejects_spoofed_extension_and_accepts_valid_png(client):
    headers = _login_admin(client)
    bad = client.post(
        "/api/v1/admin/upload",
        data={"category": "projects", "allow_pdf": "false"},
        files={"file": ("malware.png", b"<script>alert(1)</script>", "image/png")},
        headers=headers,
    )
    assert bad.status_code == 400

    # Valid minimal PNG header + bytes
    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    good = client.post(
        "/api/v1/admin/upload",
        data={"category": "projects", "allow_pdf": "false"},
        files={"file": ("screenshot.png", png_bytes, "image/png")},
        headers=headers,
    )
    assert good.status_code == 200
    assert good.json()["url"].startswith("/uploads/projects/")


def test_change_admin_password_flow(client):
    # Unauthenticated visitor cannot change password
    unauth = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "TestOwnerPass#2026",
            "new_password": "NewStrongPass#2026",
            "confirm_password": "NewStrongPass#2026",
        },
    )
    assert unauth.status_code == 401

    headers = _login_admin(client)

    # Wrong current password fails
    wrong_pw = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "WrongPassword#1",
            "new_password": "NewStrongPass#2026",
            "confirm_password": "NewStrongPass#2026",
        },
        headers=headers,
    )
    assert wrong_pw.status_code == 400

    # Weak new password rejected by validation
    weak_pw = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "TestOwnerPass#2026",
            "new_password": "weak",
            "confirm_password": "weak",
        },
        headers=headers,
    )
    assert weak_pw.status_code == 422

    # Valid password change succeeds and login works with the new password
    ok = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "TestOwnerPass#2026",
            "new_password": "NewStrongPass#2026",
            "confirm_password": "NewStrongPass#2026",
        },
        headers=headers,
    )
    assert ok.status_code == 200

    client.post("/api/v1/auth/logout")
    old_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "owner_test", "password": "TestOwnerPass#2026"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "owner_test", "password": "NewStrongPass#2026"},
    )
    assert new_login.status_code == 200

    # Restore original test password for subsequent tests
    headers = {"X-CSRF-Token": client.cookies.get("portfolio_csrf_token")}
    restore = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "NewStrongPass#2026",
            "new_password": "TestOwnerPass#2026",
            "confirm_password": "TestOwnerPass#2026",
        },
        headers=headers,
    )
    assert restore.status_code == 200


def test_forgot_and_reset_password_flow(client, caplog):
    # Unknown email still returns generic 200 (prevents user enumeration)
    unknown = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "nobody@example.com"},
    )
    assert unknown.status_code == 200

    # Request reset code for owner email and capture dev log OTP
    caplog.clear()
    with caplog.at_level("WARNING"):
        res = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "owner-test@example.com"},
        )
    assert res.status_code == 200

    otp_line = [r.message for r in caplog.records if "Password reset OTP" in r.message][-1]
    otp_code = otp_line.split(": ")[1].split(" ")[0]
    assert len(otp_code) == 6 and otp_code.isdigit()

    # Wrong OTP fails
    wrong_otp = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "owner-test@example.com",
            "otp_code": "000000" if otp_code != "000000" else "111111",
            "new_password": "ResetStrong#2026",
            "confirm_password": "ResetStrong#2026",
        },
    )
    assert wrong_otp.status_code == 400

    # Valid OTP resets password
    reset_ok = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "owner-test@example.com",
            "otp_code": otp_code,
            "new_password": "ResetStrong#2026",
            "confirm_password": "ResetStrong#2026",
        },
    )
    assert reset_ok.status_code == 200

    # Reusing same OTP fails
    reuse = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "owner-test@example.com",
            "otp_code": otp_code,
            "new_password": "AnotherPass#2026",
            "confirm_password": "AnotherPass#2026",
        },
    )
    assert reuse.status_code == 400

    # Sign in with reset password & restore original test password
    login_res = client.post(
        "/api/v1/auth/login",
        json={"identifier": "owner-test@example.com", "password": "ResetStrong#2026"},
    )
    assert login_res.status_code == 200
    headers = {"X-CSRF-Token": client.cookies.get("portfolio_csrf_token")}
    client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "ResetStrong#2026",
            "new_password": "TestOwnerPass#2026",
            "confirm_password": "TestOwnerPass#2026",
        },
        headers=headers,
    )
