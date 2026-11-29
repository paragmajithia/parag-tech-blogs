---
title: 'AuthN vs AuthZ in .NET with Auth0'
description: 'Log in with Auth0, get a JWT, and let a .NET API answer 200, 401 or 403 based on the permissions in the token. Auth0 + .NET series, Episode 1.'
series: 'auth0-dotnet'
pubDate: 'Nov 29 2026'
heroImage: '../../../assets/blog/auth0-dotnet/ep1/hero.svg'
draft: false
---

<!-- Video: when ready, replace VIDEO_ID and delete this line and the closing line below.

## Video Walkthrough

<iframe
  width="100%"
  height="450"
  src="https://www.youtube.com/embed/VIDEO_ID"
  title="AuthN vs AuthZ in .NET"
  frameborder="0"
  allowfullscreen>
</iframe>

---

-->

*Episode 1 of the [Auth0 + .NET series](/blog/auth0-dotnet/).*

## What you will build

**DocShare** is a pretend document-sharing system for two made-up companies,
Acme and Globex. **You are the developer:** you run it on your own machine and
play its users by signing in as each of them.

| Sign in as | Company | Role | Allowed to |
|---|---|---|---|
| Alice | Acme | owner | read, write, share |
| Vibha | Acme | editor | read, write |
| Carol | Globex | viewer | read |

The documents are four samples already in the code, two per company. You do not
create or upload any. In this episode you sign in, ask for the list of
documents, and see how the API decides what each request may do.

![DocShare architecture: you sign in through the web app with Auth0, and the web app calls the API with your token](../../../assets/blog/auth0-dotnet/ep1/overview.svg)

**You need:** a free Auth0 account, the .NET 10 SDK (LTS) and basic OAuth knowledge.
Docker Desktop is optional.

**Why Auth0?** It handles the login page, password storage and token signing,
so your app never has to store a password.

## AuthN vs AuthZ

| | AuthN (authentication) | AuthZ (authorization) |
|---|---|---|
| Question | Who are you? | What may you do? |
| Standard | OpenID Connect (OIDC) | OAuth 2.0 |
| Token | ID token | Access token |
| Who reads it | The client app | The API |
| DocShare example | Carol logs in | Carol (viewer) can read, but not share |

OIDC is a thin identity layer on top of OAuth 2.0. OAuth says what a token can
do. OIDC adds who the user is.

## Who is who

| OAuth role | In DocShare | Job |
|---|---|---|
| User | Alice, Vibha, Carol | Signs in |
| Client | `DocShare.Web` | Starts the login, calls the API |
| Authorization server | Auth0 | Authenticates, issues tokens |
| Resource server | `DocShare.Api` | Checks the token, returns data |

`DocShare.Web` runs the login (Authorization Code flow with PKCE) and holds the
tokens. Auth0 issues a JWT for the audience `https://docshare-api`.
`DocShare.Api` never sees a password. It only validates the token and checks its
permissions.

## What is inside the token

A JWT is `header.payload.signature`. The API verifies the signature with
Auth0's public keys, then trusts the payload. It is signed, not encrypted, so
anyone holding it can read it. A trimmed payload:

```json
{
  "iss": "https://<your-tenant>.auth0.com/",
  "sub": "auth0|abc123",
  "aud": "https://docshare-api",
  "exp": 1795500000,
  "permissions": ["read:documents"]
}
```

| Claim | The API checks |
|---|---|
| `iss` | The token came from my tenant |
| `aud` | The token was meant for this API |
| `exp` | The token has not expired |
| `permissions` | What this user may do |

How `permissions` gets there: in Auth0 you define permissions on the API, bundle
them into the roles above, and give each user a role. On the API, also turn on
**Enable RBAC** and **Add Permissions in the Access Token**. Without them there
is no `permissions` claim and every protected call returns 403.

## The .NET code

These are trimmed excerpts. The full code is in the repo.

**1. Log in (web app).** Ask for the API's audience. Without it, the access
token is not a JWT your API can read.

```csharp
builder.Services
    .AddAuth0WebAppAuthentication(o =>
    {
        o.Domain = auth0["Domain"]!;
        o.ClientId = auth0["ClientId"]!;
        // from user-secrets, never in a file
        o.ClientSecret = auth0["ClientSecret"];
    })
    .WithAccessToken(o => o.Audience = audience);
```

**2. Validate the JWT (API).** Trust only our tenant and our audience.

```csharp
builder.Services.AddAuthentication("Bearer")
    .AddJwtBearer("Bearer", o =>
    {
        // issuer; signing keys are fetched from it
        o.Authority = $"https://{domain}/";
        // https://docshare-api
        o.Audience = audience;
        // keep "permissions" as "permissions"
        o.MapInboundClaims = false;
    });
```

**3. Turn a permission into a policy.**

```csharp
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("share:documents",
        p => p.RequireClaim(
            "permissions", "share:documents"));
```

**4. Enforce it on an endpoint.**

```csharp
app.MapPost("/documents/{id:int}/share",
       (int id, DocumentStore store) => /* ... */)
   .RequireAuthorization("share:documents");
```

Order matters: call `UseAuthentication()` before `UseAuthorization()`.

## 401 vs 403, in practice

![How the API decides: an invalid or missing token gives 401, a missing permission gives 403, otherwise the request runs](../../../assets/blog/auth0-dotnet/ep1/decision.svg)

| Request | Result |
|---|---|
| `GET /health` (no token) | **200**, it is public |
| `GET /documents` (no token) | **401**, not authenticated |
| `GET /documents` as Alice or Carol, via the web app | **200**, both have `read:documents` |
| `GET /documents` with a valid token that has no permissions (Auth0 Test tab token) | **403**, authenticated but not allowed |
| `POST /documents/1/share` as Carol (viewer) | **403** by design: her token has no `share:documents` |
| `POST /documents/1/share` as Alice (owner) | **200** |

The web app only calls the read endpoint, so you will not see the two share rows
in the browser.

Remember it this way: **401** means "I do not know who you are". **403** means
"I know who you are, and the answer is no".

## Run it yourself

The [DocShare repo on GitHub](https://github.com/paragmajithia/auth0-dotnet-series)
has the code, the click-by-click Auth0 setup (tenant, API, permissions, roles,
web app, fake users) and two ways to run it:

- `dotnet run` for both projects (`DocShare.Web` on 7001, `DocShare.Api` on 7002)
- Docker Compose, on your machine, after a one-time certificate export

Setup is in [docs/ep1](https://github.com/paragmajithia/auth0-dotnet-series/tree/main/docs/ep1).
The Auth0 client secret goes into `dotnet user-secrets` (or a gitignored
`deploy/.env` for Docker). It never goes into Git.

## What this is not

This is a learning demo, not a production template. Documents are in memory,
the data is fake, and the Docker setup uses a local dev certificate.

It also answers only one question: what may this user do? It does not check
which organization the user belongs to, so Alice (Acme) and Carol (Globex) see
the same list of documents.

## Coming next

| Episode | What it adds |
|---|---|
| 2 | Per-organization login and tenant isolation (Auth0 Organizations) |
| 3 | Per-document rules with OpenFGA |
| 4 to 6 | A secured C# MCP server, acting on behalf of the user, human approval |

Plans may change. Follow along on the
[series page](/blog/auth0-dotnet/).

---

*The full code and setup guide are on GitHub, linked above.*
