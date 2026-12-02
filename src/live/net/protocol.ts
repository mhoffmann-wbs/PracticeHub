import { z } from 'zod';

// Wire formats. Everything received from peers is parsed with these schemas first.

export const CHANNELS = { hello: 'hello', chat: 'chat', av: 'av', control: 'control' } as const;

/** Sent to each new peer: the name to show. Whether someone is the host comes from their verified user id, never from what they claim. */
export const helloSchema = z.object({ name: z.string().trim().min(1).max(60) });
export type Hello = z.infer<typeof helloSchema>;

export const CHAT_MAX_LENGTH = 500;
export const chatSchema = z.object({ text: z.string().trim().min(1).max(CHAT_MAX_LENGTH) });
export type ChatPayload = z.infer<typeof chatSchema>;

/** A peer's voice/video state: joined at all, has a stream to send, and whether mic and camera are on. */
export const avStateSchema = z.object({ on: z.boolean(), sending: z.boolean(), mic: z.boolean(), cam: z.boolean() });
export type AvState = z.infer<typeof avStateSchema>;

/** The host's moderation; accepted only from the session's hosts. */
export const controlSchema = z.object({ kind: z.literal('muteAll') });
export type Control = z.infer<typeof controlSchema>;
