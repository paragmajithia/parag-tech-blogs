import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
	// Load Markdown and MDX files in the `src/content/blog/` directory.
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	// Type-check frontmatter using a schema
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			// Transform string to Date object
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
			draft: z.boolean().optional().default(false),
			// Set on episodes of a series: they are listed on the series page, not on the main-page post list.
			series: z.string().optional(),
			// Shown in the "Featured" row on the main page (keep to about 3).
			featured: z.boolean().optional().default(false),
		}),
});

// Non-technical content shown on the Beyond Work page (entries live at paragmajithia.com/home/<slug>).
// Same shape as `blog` (minus `series`/`featured`) — separate collection so it stays out of the
// Tech Blog listing and RSS feed.
const home = defineCollection({
	loader: glob({ base: './src/content/home', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
			draft: z.boolean().optional().default(false),
		}),
});

export const collections = { blog, home };
