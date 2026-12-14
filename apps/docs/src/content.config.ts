import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({
    loader: docsLoader({
      // Keep the period in version paths such as /spec/v0.1/.
      generateId: ({ entry }) => entry.replace(/^generated\//, '').replace(/\.mdx?$/, ''),
    }),
    schema: docsSchema(),
  }),
};
