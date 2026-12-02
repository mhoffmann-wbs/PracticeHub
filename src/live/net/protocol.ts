import { z } from 'zod';

// Wire formats. Everything received from peers is parsed with these schemas first.

export const CHANNELS = { hello: 'hello', chat: 'chat', av: 'av', control: 'control', hand: 'hand', screen: 'screen' } as const;

/** Sent to each new peer: the name to show. Whether someone is the host comes from their verified user id, never from what they claim. */
export const helloSchema = z.object({ name: z.string().trim().min(1).max(60) });
export type Hello = z.infer<typeof helloSchema>;

export const CHAT_MAX_LENGTH = 500;
export const chatSchema = z.object({ text: z.string().trim().min(1).max(CHAT_MAX_LENGTH) });
export type ChatPayload = z.infer<typeof chatSchema>;

/** A peer's voice/video state: joined at all, has a stream to send, and whether mic and camera are on. */
export const avStateSchema = z.object({ on: z.boolean(), sending: z.boolean(), mic: z.boolean(), cam: z.boolean() });
export type AvState = z.infer<typeof avStateSchema>;

/** A raised hand (or lowered again). */
export const handSchema = z.object({ up: z.boolean() });
export type HandState = z.infer<typeof handSchema>;

/** Whether a host is sharing their screen; accepted only from the session's hosts. */
export const screenStateSchema = z.object({ sharing: z.boolean() });
export type ScreenState = z.infer<typeof screenStateSchema>;

/** The host's moderation; accepted only from the session's hosts. `lowerHands` without peers lowers every hand. */
export const controlSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('muteAll') }),
  z.object({ kind: z.literal('lowerHands'), peers: z.array(z.string().max(100)).max(200).optional() }),
]);
export type Control = z.infer<typeof controlSchema>;
