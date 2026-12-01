import { z } from 'zod';

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const LANGUAGES = ['en', 'de'] as const;
export type ContentLanguage = (typeof LANGUAGES)[number];

export const idSchema = z.string().regex(ID_PATTERN, 'must be kebab-case (lowercase letters, digits and single dashes)');

/**
 * Front matter fields every content item has (docs/architecture.md, "Content pipeline").
 * Types add their own fields with z.strictObject({ ...commonFields, ... }), so typos in
 * field names are reported instead of silently ignored.
 */
export const commonFields = {
  id: idSchema,
  title: z.string().trim().min(1, 'must not be empty'),
  description: z.string().trim().min(1).optional(),
  courses: z.array(z.string()).min(1, 'needs at least one course'),
  topics: z.array(z.string()).default([]),
  /** Defaults to the site's default language (content/site.yml). */
  lang: z.enum(LANGUAGES).optional(),
  visibility: z.enum(['public', 'hidden']).default('public'),
  /** GitHub logins; the in-app editors fill this in. */
  authors: z.array(z.string()).default([]),
};

export const commonFrontMatterSchema = z.strictObject(commonFields);
export type CommonFrontMatter = z.infer<typeof commonFrontMatterSchema>;
