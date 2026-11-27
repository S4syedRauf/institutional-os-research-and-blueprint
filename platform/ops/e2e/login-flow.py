#!/usr/bin/env python3
"""ops/e2e/login-flow.py — a real authorisation-code + PKCE sign-in against the compose Keycloak,
then a real call to the API with the issued access token (T-1.2 stretch, runs in CI only).

What it proves (and what it does not):
  + Keycloak really issues a code for the `ios-web` public client with PKCE S256,
  + the token endpoint accepts the code + verifier, the access token carries aud=institution-os,
  + the API (real JWKS fetch over http from the IdP, real DB) accepts that token on GET /v1/me,
  + the same API refuses no token, a tampered token, and a token for the wrong code verifier.
  - it is NOT a browser: the SPA's own redirect handling is covered by apps/web/src/auth/auth.e2e.test.tsx.

Standard library only. Exit 0 = every assertion held.
"""
import base64
import hashlib
import html.parser
import json
import os
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request

IDP = os.environ.get("IDP", "http://idp.localhost:8081/realms/ios")
API = os.environ.get("API", "http://localhost:3000")
CLIENT_ID = os.environ.get("CLIENT_ID", "ios-web")
REDIRECT = os.environ.get("REDIRECT_URI", "http://localhost:8080/auth/callback")
USER = os.environ.get("KC_USER", "dev.admin")
PASSWORD = os.environ.get("KC_PASSWORD", "dev-only-password")
SUBJECT = "6f1b7d3e-2a44-4c1e-9a55-0d1e5b7c9a01"


def fail(msg):
    print(f"FAIL: {msg}")
    sys.exit(1)


def ok(msg):
    print(f"ok   {msg}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


opener = urllib.request.build_opener(NoRedirect)
cookies = {}  # handled by hand: http.cookiejar's domain policy is stricter than a browser's for *.localhost


def call(url, data=None, headers=None):
    """Return (status, headers, body) without raising on 3xx/4xx/5xx."""
    h = dict(headers or {})
    if cookies and urllib.parse.urlparse(url).hostname == urllib.parse.urlparse(IDP).hostname:
        h["Cookie"] = "; ".join(f"{k}={v}" for k, v in cookies.items())
    req = urllib.request.Request(url, data=data, headers=h)
    try:
        with opener.open(req, timeout=20) as r:
            status, hdrs, body = r.status, r.headers, r.read().decode()
    except urllib.error.HTTPError as e:
        status, hdrs, body = e.code, e.headers, e.read().decode()
    for sc in hdrs.get_all("Set-Cookie") or []:
        name, _, rest = sc.partition("=")
        cookies[name.strip()] = rest.split(";", 1)[0]
    return status, hdrs, body


class LoginForm(html.parser.HTMLParser):
    action = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "form" and a.get("id") == "kc-form-login":
            self.action = a.get("action")


def b64url(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


verifier = b64url(secrets.token_bytes(48))
challenge = b64url(hashlib.sha256(verifier.encode()).digest())
state = b64url(secrets.token_bytes(12))

# 1. start the authorisation request (what the SPA's signinRedirect does)
q = urllib.parse.urlencode({
    "client_id": CLIENT_ID, "redirect_uri": REDIRECT, "response_type": "code", "scope": "openid profile",
    "code_challenge": challenge, "code_challenge_method": "S256", "state": state,
})
status, _, page = call(f"{IDP}/protocol/openid-connect/auth?{q}")
if status != 200:
    fail(f"authorisation endpoint answered {status}, expected the login page (200)")
form = LoginForm()
form.feed(page)
if not form.action:
    fail("no Keycloak login form found")
ok("IdP served the login form for the PKCE request")

# 2. submit credentials; Keycloak answers 302 to the redirect_uri with ?code=
body = urllib.parse.urlencode({"username": USER, "password": PASSWORD, "credentialId": ""}).encode()
status, headers, resp = call(form.action.replace("&amp;", "&"), data=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
if status != 302:
    print("cookies sent:", sorted(cookies))
    print("response body (first 600 chars):", resp[:600])
    fail(f"login POST answered {status}, expected 302")
loc = headers.get("Location", "")
if not loc.startswith(REDIRECT):
    fail(f"redirected to {loc!r}, expected {REDIRECT}")
params = urllib.parse.parse_qs(urllib.parse.urlparse(loc).query)
if params.get("state", [None])[0] != state:
    fail("state mismatch on the redirect")
code = params.get("code", [None])[0]
if not code:
    fail("no authorisation code on the redirect")
ok("credentials accepted; redirected to the SPA callback with code + matching state")


def exchange(code_value, verifier_value):
    data = urllib.parse.urlencode({
        "grant_type": "authorization_code", "client_id": CLIENT_ID, "code": code_value,
        "redirect_uri": REDIRECT, "code_verifier": verifier_value,
    }).encode()
    return call(f"{IDP}/protocol/openid-connect/token", data=data, headers={"Content-Type": "application/x-www-form-urlencoded"})


# 3. a wrong verifier must NOT redeem the code (PKCE actually enforced) ...
status, _, _ = exchange(code, b64url(secrets.token_bytes(48)))
if status == 200:
    fail("token endpoint accepted a code with the WRONG PKCE verifier")
ok(f"wrong code_verifier refused by the IdP (HTTP {status})")

# ... and the code is single-use, so run a second login for the real exchange.
cookies.clear()
verifier = b64url(secrets.token_bytes(48))
challenge = b64url(hashlib.sha256(verifier.encode()).digest())
state = b64url(secrets.token_bytes(12))
q = urllib.parse.urlencode({
    "client_id": CLIENT_ID, "redirect_uri": REDIRECT, "response_type": "code", "scope": "openid profile",
    "code_challenge": challenge, "code_challenge_method": "S256", "state": state,
})
_, _, page = call(f"{IDP}/protocol/openid-connect/auth?{q}")
form = LoginForm()
form.feed(page)
_, headers, _ = call(form.action.replace("&amp;", "&"), data=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
code = urllib.parse.parse_qs(urllib.parse.urlparse(headers.get("Location", "")).query).get("code", [None])[0]
if not code:
    fail("second login produced no code")
status, _, raw = exchange(code, verifier)
if status != 200:
    fail(f"token exchange answered {status}: {raw[:200]}")
tokens = json.loads(raw)
access = tokens["access_token"]
if "refresh_token" in tokens:
    ok("(note) the IdP also issued a refresh token; the SPA keeps it in memory only")
claims = json.loads(base64.urlsafe_b64decode(access.split(".")[1] + "=="))
aud = claims.get("aud")
aud = aud if isinstance(aud, list) else [aud]
if "institution-os" not in aud:
    fail(f"access token audience is {aud}, expected institution-os")
if claims.get("iss") != IDP:
    fail(f"access token issuer is {claims.get('iss')!r}, expected {IDP!r}")
if claims.get("sub") != SUBJECT:
    print("claims:", json.dumps({k: claims.get(k) for k in ("iss", "sub", "aud", "azp", "preferred_username", "scope")}))
    if not claims.get("sub"):
        # Regression guard (T-1.2b). Keycloak >= 25 puts `sub` in the token through the oidc-sub-mapper that lives
        # in the built-in `basic` client scope. Without `basic` in defaultClientScopes the claim is null,
        # app.resolve_account(iss, sub) resolves nothing, and every authenticated request becomes a 401.
        fail('token missing sub: check the "basic" client scope in ops/keycloak/realm-export.json '
             '(see ops/keycloak/README.md); the API cannot resolve an account without it')
    fail(f"access token subject is {claims.get('sub')!r}, not the fixture user {SUBJECT!r}")
ok("code + correct verifier redeemed; access token has iss, sub and aud=institution-os")

# 4. the API accepts the real token ...
auth = {"Authorization": f"Bearer {access}"}
status, _, raw = call(f"{API}/v1/me", headers=auth)
if status != 200:
    fail(f"GET /v1/me with a real token answered {status}: {raw[:200]}")
me = json.loads(raw)
print("     /v1/me ->", json.dumps(me)[:300])
ok("API accepted the real IdP token (JWKS fetched from Keycloak, account resolved in the database)")

# 5. ... and refuses everything else
status, _, _ = call(f"{API}/v1/me")
if status != 401:
    fail(f"no token answered {status}, expected 401")
ok("no token -> 401")
head, payload, sig = access.split(".")
flipped = sig[:-2] + ("AA" if not sig.endswith("AA") else "BB")
status, _, _ = call(f"{API}/v1/me", headers={"Authorization": f"Bearer {head}.{payload}.{flipped}"})
if status != 401:
    fail(f"tampered signature answered {status}, expected 401")
ok("tampered signature -> 401")
print("LOGIN FLOW OK")
