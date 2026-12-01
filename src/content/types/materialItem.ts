import { z } from 'zod';
import { LANGUAGES } from '../frontMatter.ts';

// What the app loads from content/material/<id>.json.
export const materialItemSchema = z.object({
  key: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  courses: z.array(z.string()),
  topics: z.array(z.string()),
  lang: z.enum(LANGUAGES),
  body: z.string(),
});

export type MaterialItem = z.infer<typeof materialItemSchema>;
