# Deployment Guide: paragmajithia.com

This is a reference for how this blog is actually built and deployed — not a
from-scratch tutorial. Use it to remember how the pieces fit together and how
to publish a new post. For local dev commands and generic project info, see
[README.md](README.md) — this file only covers what's specific to how *this*
site is actually run.

**Live stack:**

- **Framework:** Astro (default `blog` starter template, content collections)
- **Repo:** [github.com/paragmajithia/parag-tech-blogs](https://github.com/paragmajithia/parag-tech-blogs) — public
- **Hosting:** Cloudflare Pages, auto-deployed from GitHub on every push to `main`
- **Domain:** `paragmajithia.com`, bought on Namecheap, DNS + custom domain managed in Cloudflare
- **Cost:** $0/month (domain renewal on Namecheap is the only recurring cost)

---

## 1. How the pieces connect

```mermaid
flowchart LR
    A["📝 Write / edit a .md post"] --> B["git push"]
    B -->|"webhook via Cloudflare's\ninstalled GitHub App"| C{"Which branch?"}
    C -->|"main"| D["Cloudflare Pages\nProduction build"]
    C -->|"other branch / PR"| E["Cloudflare Pages\nPreview build"]
    D --> F["npm install →\nnpm run build →\ndist/"]
    E --> G["npm install →\nnpm run build →\ndist/"]
    F --> H(["🌐 paragmajithia.com\nlive, HTTPS"])
    G --> I(["🔍 *.pages.dev\npreview only"])

    style H fill:#2f7d4f,color:#fff,stroke:none
    style I fill:#8a6d1a,color:#fff,stroke:none
```

**The mechanism, concretely:**

1. **The link is a GitHub App, not a personal access token.** When the
   Cloudflare Pages project was first created, Cloudflare's GitHub App
   ("Cloudflare Pages") was installed against the `paragmajithia` GitHub
   account with access to this repo. You can see/manage that install at
   GitHub → **Settings → Applications → Installed GitHub Apps**. This app is
   what lets Cloudflare receive push events — there's no secret key stored in
   this repo to make it work.
2. **Every push triggers a webhook.** GitHub notifies Cloudflare of the new
   commit on `main`. Cloudflare spins up a fresh build container, clones the
   repo at that commit, installs dependencies, and runs the configured
   **build command** (`npm run build`) and publishes whatever's in the
   configured **build output directory** (`dist`, Astro's default).
3. **`main` = production.** The Cloudflare Pages project has `main` set as
   its **production branch** — a push there deploys straight to
   `paragmajithia.com`. Pushing any *other* branch (or opening a PR) instead
   creates a separate **preview deployment** on a `*.pages.dev` URL, without
   touching production — useful for trying a risky change safely.
4. **Where to look if something needs changing:** Cloudflare dashboard →
   **Workers & Pages → (this Pages project) → Settings**. The **Builds &
   deployments** tab holds the build command / output directory / production
   branch; the **Git** section shows the GitHub repo connection and lets you
   disconnect/reconnect it. The **Deployments** tab shows the build log for
   every push, including failures.

There is no manual deploy step. You never log into Cloudflare to publish a
post — only if a build fails, or to change build settings, DNS, or the
domain mapping, which is rare.

---

## 2. Actual folder structure

This project uses Astro's **default blog starter** with content collections
— not a themed template like AstroPaper. The map that matters:

```text
parag-tech-blogs/
│
├── src/
│   ├── content/
│   │   ├── blog/                  ← TECHNICAL POSTS GO HERE (.md / .mdx) — served at /blog/<slug>/, listed on the main page (/)
│   │   │   ├── gcp-bills-post.md
│   │   │   ├── why-i-started-writing.md
│   │   │   ├── sample-rag-society.md
│   │   │   └── auth0-dotnet/      ← a series: index.md (series page) + one file per episode
│   │   └── home/                  ← NON-TECHNICAL CONTENT GOES HERE — served at /home/<slug>/
│   │       └── borrowed-wisdom.md
│   │
│   ├── content.config.ts          ← frontmatter schema for BOTH collections (title, description, pubDate, updatedDate, heroImage, draft; blog also has series and featured)
│   ├── consts.ts                  ← SITE_TITLE, SITE_DESCRIPTION, TECH_BLOG_TITLE, BEYOND_WORK_TITLE, contact email / LinkedIn / GitHub / resume path
│   ├── pages/
│   │   ├── index.astro            ← the main page, "/": intro with headshot and buttons, focus-area chips, Featured row, and the post list (Tech Blog)
│   │   ├── beyond-work.astro      ← the "Beyond Work" tab: non-technical page, lists `home` collection entries as cards
│   │   ├── about.astro            ← the About page: story, resume download, contact buttons
│   │   ├── blog/[...slug].astro   ← individual technical post route
│   │   ├── home/[...slug].astro   ← individual non-technical entry route
│   │   └── rss.xml.js             ← RSS feed (technical posts only)
│   ├── components/                ← Header, Footer, BaseHead (meta tags + theme script), ThemeToggle, Headshot, etc.
│   ├── styles/global.css          ← colours (light + dark variables), typography, shared buttons
│   └── assets/                    ← images imported into content (e.g. src/assets/blog/..., src/assets/home/..., about.jpeg headshot)
│
├── public/                        ← static files served as-is, unprocessed (favicon, resume PDF, og-image.png, downloadable PDFs, etc.)
├── scripts/og-image/              ← source + render script for public/og-image.png (the link-preview image)
├── astro.config.mjs                ← site config, integrations (mdx, sitemap)
└── package.json
```

**Rule of thumb:**

- Writing a new technical post? → `src/content/blog/`, appears at `/blog/<slug>/`
- Writing a series? → `src/content/blog/<series>/index.md` is the series page; each episode sits beside it with `series: '<series>'` and gets a link added to that page by hand. Images go in `src/assets/blog/<series>/`, and paths from these files need one more level (`../../../assets/...`)
- Writing new non-technical content (the Beyond Work tab)? → `src/content/home/`, appears at `/home/<slug>/` and auto-lists as a card on `/beyond-work` — no page code to touch, same workflow as a blog post
- Adding an image for either? → `src/assets/<collection>/<entry-name>/` and `import` it in the `.md`/`.mdx` frontmatter as `heroImage`, or import inline in `.mdx`
- Changing site title/description, tab labels, or contact details? → `src/consts.ts`
- Updating the downloadable resume? → replace `public/Parag-Majithia-Resume.pdf` (keep the filename; it's linked from the About page). It's the public copy, so leave the phone number off
- Changing the About page? → `src/pages/about.astro`
- Changing header/nav links? → `src/components/Header.astro`
- Changing colours or the dark theme? → the variables at the top of `src/styles/global.css` (`:root` is light, `:root[data-theme='dark']` is dark). The theme is applied before first paint by the inline script in `src/components/BaseHead.astro` and switched by `src/components/ThemeToggle.astro`; it follows the visitor's system setting until they click the toggle, then remembers the choice
- Changing the focus-area chips on the main page? → the `focus` list at the top of `src/pages/index.astro`
- Changing the headshot? → replace `src/assets/about.jpeg` (square photo); it's cropped by `src/components/Headshot.astro`. Then re-run the link-preview render below, since that image includes the photo
- Changing the link-preview image (what LinkedIn / WhatsApp / Slack show for any page)? → edit `scripts/og-image/index.html`, then run `powershell -File scripts/og-image/render.ps1` (needs Edge or Chrome) to rewrite `public/og-image.png`, and commit it. Every page uses this one image

> Header nav links to **Tech Blog** (`/`, the main page; posts live under
> `/blog/<slug>/`), **Beyond Work** (`/beyond-work`) and **About** (all
> internal pages), plus the light/dark toggle and GitHub/LinkedIn icons.
> `/blog` redirects to `/`, and old slugs can be redirected in
> `astro.config.mjs` (`redirects`). There is no separate "GCP Labs" nav link —
> GCP content lives as regular posts in the Tech Blog instead.

### `public/` vs `src/assets/` — which one?

Default to **`src/assets/`** for anything importable — mainly images referenced
as `heroImage` in frontmatter. Astro/Vite processes these: images get resized
and served as `.webp` via `<Image>`, and the output filename is
content-hashed (e.g. `cover.B8xNvoBk.svg`) for cache-busting.

Use **`public/`** instead when a file needs a **fixed, human-readable URL
that never changes between builds** — because it's downloaded/shared/bookmarked
directly rather than only ever linked to from within a page. Concretely:

- `favicon.svg`, `favicon.ico` — referenced by exact path in `<head>`
- `Parag-Majithia-Resume.pdf` — the public resume download linked from About and the main page
- `og-image.png` — the 1200×630 link-preview image referenced by every page's Open Graph tags (generated, see above)
- `public/home/<entry-name>/download.pdf` — e.g. the "Borrowed Wisdom" PDF at
  `public/home/borrowed-wisdom/download.pdf` → stable link
  `paragmajithia.com/home/borrowed-wisdom/download.pdf`. It's organized under
  the same `<collection>/<entry-name>/` naming as `src/assets/`, just rooted
  in `public/` instead — this is the one deliberate exception to "everything
  importable lives in `src/assets/`," made because a downloadable file
  benefits more from a stable filename than from content-hash cache-busting.

---

## 3. Frontmatter reference

Schema is enforced by `src/content.config.ts`:

```markdown
---
title: 'Stop Surprise GCP Bills with an Automatic Billing Kill Switch'
description: 'Cloud budgets tell you that you''re in trouble. A kill switch does something about it'
pubDate: 'Jun 14 2026'
heroImage: '../../assets/blog/gcp-bills/gcp-bills-hero.png'
---
```

| Field | Required | Notes |
| --- | --- | --- |
| `title` | Yes | String |
| `description` | Yes | String |
| `pubDate` | Yes | Coerced to a `Date` — most human-readable formats work (e.g. `'Jun 14 2026'`), but stay consistent |
| `updatedDate` | No | Same format as `pubDate` |
| `heroImage` | No | Relative path to an image under `src/assets/` — Astro optimizes it via `image()` |
| `series` | No | Series folder name on an episode (e.g. `auth0-dotnet`). Hides it from the main-page post list (it stays in the RSS feed); link it from `src/content/blog/<series>/index.md` |
| `featured` | No | Blog only. `true` shows the post (or series page) in the **Featured** row on the main page (max 3 are shown). Defaults to `false` |
| `draft` | No | `true` = excluded from the post list, RSS feed, and doesn't even get a page built at `/blog/<slug>/`. Defaults to `false` |

To work on a post ahead of publishing, add `draft: true` to its frontmatter,
push whenever you like (nothing appears live), then flip it to `false` (or
delete the line) when it's ready.

Embedding video (e.g. YouTube) works via a raw `<iframe>` in the Markdown
body, as done in `gcp-bills-post.md`.

---

## 4. Publishing a new post (your actual weekly workflow)

```bash
# 1. Create the file
#    src/content/blog/my-new-post.md

# 2. Write frontmatter (copy from an existing post) + content

# 3. If it has an image, drop it under src/assets/blog/<post-name>/
#    and reference it as heroImage in frontmatter, or import + <Image />
#    inline for an MDX post

# 4. Preview locally
npm run dev
# open http://localhost:4321/  (posts are at /blog/<slug>/)

# 5. Ship it
git add .
git commit -m "post: my new post title"
git push
```

Same workflow for non-technical content, just swap `blog` for `home` in every
path (`src/content/home/my-new-entry.md`, `src/assets/home/<entry-name>/`,
preview at `http://localhost:4321/beyond-work`) — it'll appear as a card on
the Beyond Work page automatically.

Cloudflare picks up the push, builds, and deploys automatically — live in
roughly 60–90 seconds. Check the **Workers & Pages → your project →
Deployments** tab in Cloudflare if you want to watch the build log.

---

## 5. Domain & DNS (already configured — reference only)

```mermaid
flowchart LR
    A["Namecheap\ndomain registrar"] -->|"nameservers point to"| B["Cloudflare DNS\nauthoritative"]
    B --> C["Cloudflare Pages\ncustom domain"]
    C --> D(["🌐 paragmajithia.com\nfree auto-renewing HTTPS"])

    style D fill:#2f7d4f,color:#fff,stroke:none
```

- Domain `paragmajithia.com` is registered on **Namecheap**.
- Namecheap's nameservers were pointed to **Cloudflare's** nameservers, so
  Cloudflare is the authoritative DNS for the domain (not Namecheap's DNS
  panel).
- The domain is attached to the Cloudflare Pages project as a **custom
  domain**, which gives free auto-renewing HTTPS.
- You should not need to touch DNS again unless adding something new (e.g. a
  subdomain, an email-sending record like SPF/DKIM if you ever send mail
  from the domain).

If the site ever appears down but the GitHub push succeeded, check in this
order: Cloudflare Pages deployment log → Cloudflare custom domain status →
Namecheap nameserver settings (should still point at Cloudflare).

---

## 6. Local dev

Commands are the same as any Astro project — see README.md's **Commands**
table (`npm install` / `npm run dev` / `npm run build` / `npm run preview`).
Two things worth knowing beyond that table:

- `npm run build` is exactly what Cloudflare runs on every push — if it
  fails locally, it'll fail on Cloudflare too.
- Node.js `>=22.12.0` is required (see `package.json` → `engines`).

---

## 7. Troubleshooting

| Problem | Likely cause | Fix |
| --- | --- | --- |
| Build fails on Cloudflare | Bad frontmatter (missing required field, invalid `pubDate`) | Check the file against the schema in `content.config.ts` |
| Image not showing | Wrong relative path from the `.md` file, or image not under `src/assets/` | Path is relative to the post file, e.g. `../../assets/blog/...` |
| Post not appearing after push | Push didn't land on `main`, or Cloudflare build failed | Check GitHub Actions/commit landed on `main`, then check Cloudflare deployment log |
| Site not loading on `paragmajithia.com` | DNS/nameserver issue | Confirm Namecheap nameservers still point to Cloudflare; check custom domain status in Pages project |
| `npm run dev` fails locally | Node version too old | Needs Node `>=22.12.0` |
| LinkedIn / WhatsApp still shows an old or missing link preview | They cache previews for days | Paste the URL into LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/) to force a refresh; check `og:image` points to `https://paragmajithia.com/og-image.png` |
| Dark mode looks wrong on a new page | A hard-coded colour instead of a theme variable | Use `rgb(var(--black))`, `var(--accent)` etc. from `global.css`, never `white` / `#fff` / hex values |

---

## 8. Notes for the future

1. **The GitHub repo is the source of truth.** Cloudflare Pages is just a
   build/deploy target — nothing important lives only in Cloudflare.
2. **Backups:** posts are plain Markdown in a public GitHub repo, so they're
   already backed up by git history. No extra step needed.
3. **Cloudflare Pages** has been in maintenance mode (Cloudflare's focus
   shifted to Workers) since 2025, but continues to run reliably for static
   sites. If a migration is ever needed, Astro output is portable to any
   static host (Vercel, Netlify, GitHub Pages) in under an hour.
