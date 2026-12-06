# Parag Majithia — Tech Blog

Source for [paragmajithia.com](https://paragmajithia.com) — war stories and
architectural notes from two decades in enterprise tech: .NET, GCP, identity
and agentic AI.

Built with [Astro](https://astro.build) (started from the default `blog`
template, with content collections) and deployed automatically to Cloudflare
Pages on every push to `main`.

Features:

- Tech Blog as the main page (`/`), a separate **Beyond Work** tab, and an About page with resume download
- Light / dark theme with a header toggle (follows the system setting, remembers the choice)
- Featured posts, multi-part series, and non-technical entries — all plain Markdown
- SEO: canonical URLs, Open Graph / Twitter tags with a 1200×630 link-preview image, sitemap, RSS feed
- Markdown & MDX support

## 🚀 Project Structure

```text
├── public/        (resume PDF, link-preview image, favicons, downloads)
├── scripts/       (og-image: regenerates the link-preview image)
├── src/
│   ├── assets/
│   ├── components/
│   ├── content/
│   ├── layouts/
│   ├── pages/
│   └── styles/
├── astro.config.mjs
├── README.md
├── package.json
└── tsconfig.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

The `src/content/` directory contains "collections" of related Markdown and MDX documents: technical posts in `src/content/blog/` (served at `/blog/<slug>/` and listed on the main page, `/`) and non-technical content in `src/content/home/` (served at `/home/`, listed on the Beyond Work page at `/beyond-work`). A multi-part series gets its own folder under `src/content/blog/` and appears as a single entry in the post list. Both are retrieved via `getCollection()` and type-checked against the schemas in `src/content.config.ts`. See [Astro's Content Collections docs](https://docs.astro.build/en/guides/content-collections/) to learn more. For the day-to-day publishing workflow and the site's actual folder conventions, see [deploy-guide.md](deploy-guide.md).

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Check out [documentation](https://docs.astro.build)
