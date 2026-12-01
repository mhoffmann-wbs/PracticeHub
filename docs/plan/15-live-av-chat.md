# Step 15 — Live voice, video and chat

Goal: during live sessions, the class can talk, see each other and chat inside PracticeHub, by porting the peer-to-peer code from DataScienceEscapeRooms.

## Starting point

`../DataScienceEscapeRooms` already has: Trystero over public relays behind a `Transport` interface (`src/net/`), zod-validated messages, chat, and proximity voice/video (`src/av/`), with its networking notes in `docs/architecture/networking.md`. Read those before starting; its rules carry over (networking only through `Transport`, peers untrusted, create every channel synchronously right after `join`).

## Scope

- Port `Transport`, the A/V module and chat into `src/live/net/` and `src/live/av/`; remove proximity logic (everyone in a session room hears everyone; the instructor can mute all).
- One Trystero room per live session (room id derived from the session id plus a secret stored in the session document, so only batch members can find it).
- Signalling: evaluate Trystero's Firebase strategy (uses the Firebase Realtime Database on the Spark plan, 100 simultaneous connections) against the public relays the escape rooms use; pick one and record why.
- UI: a collapsible side panel in the student and host views with chat, participant list, mic/camera toggles, and a video grid; on the presenter view only the instructor's camera (optional).
- Mesh limits: P2P video doesn't scale to a full class. Default to audio for everyone and video for the host plus up to ~6 participants who turn it on; document the limit. A TURN server setting for restrictive networks stays optional, as in the escape rooms.
- Chat messages aren't stored (ephemeral), unless the instructor exports the transcript at the end.

## Acceptance

- Host and three students in four browsers can hear each other, chat, and see the host's video during a live quiz.
- Closing the session ends all peer connections.
