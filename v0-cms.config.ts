import { z } from 'zod'
import { defaultSchema, defineCollection, defineConfig, fields } from 'v0-cms/config'

export default defineConfig({
  collections: {
    pages: defineCollection({
      label: 'Website pages',
      schema: defaultSchema.extend({
        eyebrow: z.string().default(''),
        headline: z.string().default(''),
        summary: z.string().default(''),
        actionLabel: z.string().default(''),
        actionHref: z.string().default(''),
        phone: fields.textarea().default(''),
        address: fields.textarea().default(''),
      }),
    }),
    faqs: defineCollection({
      label: 'Frequently asked questions',
      schema: defaultSchema.extend({
        question: z.string().default(''),
        sortOrder: z.number().int().default(0),
      }),
    }),
  },
})
