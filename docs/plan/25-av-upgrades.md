# Step 25 — Voice and video: screen sharing, raised hands, speaking indicators

Goal: live sessions work more like a classroom call: the instructor can show their screen, students can ask to speak without interrupting, and everyone can see who is talking.

## Scope

- Screen sharing from the host to everyone in the session, whether or not they joined voice.
- "Raise hand" for students; the host sees raised hands in order and lowers one or all.
- Speaking indicators on camera tiles and in the people list.
- From the ideas list, but not built here (see below): a TURN server for restrictive networks and Trystero's `scale()` plugin for classes over ~30.

## As built

- **Streams have a kind.** `NetRoom.sendStream(stream, to, kind)` and `onPeerStream(handler(stream, peerId, kind))`, with `kind` `av` (microphone and camera) or `screen`, carried in Trystero's stream metadata. Metadata comes from peers, so anything but `{ kind: 'screen' }` counts as `av`; `Media` ignores screens. The memory transport replays the latest stream of each kind to late subscribers, like peer joins (a newcomer can be sent a stream while its room is still being built).
- **Screen** (`src/live/net/screen.ts`): the host announces `{ sharing }` on the `screen` channel and sends the stream to every known peer, and to newcomers once their hello arrives. Receivers show a screen only from peers whose verified user id is a host (`avHosts`), so a student can't push a screen. `captureScreen` (`src/live/av/screenCapture.ts`) asks for a screen, window or tab without audio, at most 10 fps and 1080p, `contentHint: 'detail'` (sharp text, small upload); stopping in the browser's own bar stops sharing. Students see it above their page with a full-screen button; the host sees a small preview with a hint to share a window rather than the whole screen.
- **Hands** (`src/live/net/hands.ts`): `{ up }` on the `hand` channel, re-sent to newcomers. Each browser orders hands by when it saw them go up. The control channel gained `{ kind: 'lowerHands', peers? }`; like "Mute everyone", peers accept it only from hosts, and a student whose hand was lowered gets a toast. The people list puts raised hands first; the host has "Lower" per person and "Lower all", and a count on the collapsed panel's button.
- **Speaking** (`src/live/av/speaking.ts`): a `SpeakingDetector` measures the level of every audio stream that is unmuted (our own and the ones we receive) with one `AudioContext` and an `AnalyserNode` per stream, every 120 ms; a stream counts as speaking above an RMS of 0.02 and stays so for 600 ms after the last loud moment, so pauses don't flicker (`nextSpeaking`, pure and tested). Nothing is sent: every browser measures for itself. Tiles get a ring, the people list a bar.
- **Not built: TURN.** The app already takes a TURN server from `VITE_TURN_URLS`, `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL` (repository variables `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` in the deploy workflow). What's missing is a server, which is an account and possibly a cost decision: a hosted service with a free tier (e.g. Metered's Open Relay or Cloudflare Calls' TURN) or a coturn instance. On a static site the credential is in the page, so a long-lived credential can be used by anyone who reads it; prefer a service that limits use per credential, and rotate it. Listed in the plan's "Ideas".
- **Not built: `scale()`.** Trystero 0.27's plugin routes data over several hops once a room exceeds its direct-peer limit, which would help chat and presence in large rooms, but voice, video and screens still need a direct connection per receiver, so the A/V limits wouldn't move; and it can't be tested here beyond a handful of browsers. For classes well beyond 30 with voice, a media server (SFU) is the real answer. Listed in the plan's "Ideas".

Covered by `src/live/net/liveRoom.test.ts` (hands in order, newcomers, only hosts lower them; a host's screen reaches everyone and newcomers, a student's claimed screen is ignored), `src/live/av/speaking.test.ts`, and `tests/e2e/liveAv.spec.ts` (four browsers: the host sees a student speaking with Chromium's beeping fake microphone, a raised hand is shown first and lowered by the host, the host's screen plays for all three students and disappears when sharing stops).

## Acceptance

- In a live session, the host shares the screen and every student sees it; a student raises a hand, the host sees it and lowers it; the person speaking is marked.
