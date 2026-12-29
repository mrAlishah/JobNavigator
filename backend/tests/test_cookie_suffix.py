"""Two installs behind one host name: browsers share cookies between ports, so each needs its own names."""
import pytest

from backend.accounts import auth as A
from backend.models.db import Account
from backend.tests.r4_support import API_KEY, client  # noqa: F401 (fixture)


@pytest.mark.parametrize("suffix, name", [
    ("", "jn_session"), ("elsa", "jn_session_elsa"), ("a b;=x", "jn_session_abx"), (";", "jn_session")])
def test_suffix_makes_a_valid_cookie_name(monkeypatch, suffix, name):
    monkeypatch.setenv("JN_COOKIE_SUFFIX", suffix)
    assert A._cookie_name("jn_session") == name


def test_login_survives_the_cookies_of_the_other_install(client, test_db, monkeypatch):
    client.headers.pop("X-Test-Act-As", None)
    client.headers.pop("X-API-Key", None)
    client.cookies.clear()
    other = {"jn_session": "key-of-the-other-install", "jn_account": "signed.elsewhere"}
    for name, value in other.items():
        client.cookies.set(name, value)
    monkeypatch.setattr(A, "SESSION_COOKIE", "jn_session_elsa")
    monkeypatch.setattr(A, "COOKIE_NAME", "jn_account_elsa")
    owner = test_db.query(Account).filter(Account.role == "owner").one()

    assert client.get("/api/jobs").status_code == 401
    assert client.post("/api/auth/set-session", json={"api_key": API_KEY}).status_code == 200
    assert client.post("/api/auth/switch", json={"account_id": str(owner.id)}).status_code == 200
    assert client.get("/api/jobs").status_code == 200
    assert {"jn_session_elsa", "jn_account_elsa"} <= set(client.cookies.keys())

    out = client.post("/api/auth/logout").headers.get_list("set-cookie")
    assert sorted(c.split("=")[0] for c in out) == ["jn_account_elsa", "jn_session_elsa"]
    assert {k: client.cookies.get(k) for k in other} == other     # the other install stays signed in
