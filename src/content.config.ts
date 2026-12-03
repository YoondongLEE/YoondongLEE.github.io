import {defineCollection} from 'astro:content';
import {z} from 'astro/zod';
import {glob} from 'astro/loaders';
const common={title:z.string(),description:z.string(),date:z.coerce.date(),tags:z.array(z.string()).default([]),draft:z.boolean().default(false)};
export const collections={blog:defineCollection({loader:glob({pattern:'**/*.{md,mdx}',base:'./src/content/blog'}),schema:z.object({...common,category:z.string()})}),projects:defineCollection({loader:glob({pattern:'**/*.{md,mdx}',base:'./src/content/projects'}),schema:z.object({...common,period:z.string(),role:z.string(),featured:z.boolean().default(false)})})};
