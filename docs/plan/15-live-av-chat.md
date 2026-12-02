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

## As built

- **Code**: `src/live/net/` (ported from the escape rooms, without proximity) holds the `Transport` contract (`transport.ts`), the Trystero adapter (`trysteroTransport.ts`, the only module that imports Trystero; ESLint enforces it), an in-process `MemoryHub` for tests, the zod wire formats (`protocol.ts`), `Presence` (names from each peer's hello), `Chat`, `Media` (voice and video with everyone who joined it) and `LiveRoom`, which bundles them for one session. `src/live/av/localMedia.ts` owns the microphone and camera. The UI is `src/sections/live/av/`: `LiveAv` wraps the host's controls page and the student page, `useLiveRoom` joins and leaves the room, `PresenterCamera` is the presenter view's camera.
- **Trystero 0.27** (the escape rooms use 0.26): peers have a verified `userId` (the same in all tabs of a browser, kept in `ph.liveIdentity`), listeners replay only on request, and `onError` reports relays that can't be reached and peers that couldn't be connected, which the panel explains. The packages are pinned to one exact version, since strategies and core must match.
- **Room**: the session document gets `avSecret` (128 random bits, set at the start and never changed) and `avHosts` (the Trystero user ids of the host's browsers, which only the host may add). The room id is `<sessionId>-<avSecret>` and the secret is also the room password, so only participants and instructors (who can read the session) find the room, and the signalling is encrypted. Sessions started before this step have no secret and show no panel.
- **Signalling: Trystero's public Nostr relays**, as in the escape rooms, rather than its Firebase strategy. The Firebase strategy would need the Realtime Database set up and secured with its own rules, caps the Spark plan at 100 simultaneous connections (two parallel classes reach that), and would bring a second Firebase SDK module outside `src/data/`. The public relays need nothing set up and see only encrypted handshakes; the risk is that relays go down, which Trystero offsets by using several at once. `VITE_SIGNALING_URLS` switches to self-hosted relays (`@trystero-p2p/ws-relay`, `npm run signaling` runs one locally); the end-to-end tests use that, so they run without the internet.
- **Host controls**: "Mute everyone" sends a control message that students accept only from a peer whose verified user id is in `avHosts`; they can unmute again. The host's name in the people list and chat is marked "Instructor" by the same check, never by what a peer claims.
- **Mesh limits**: everyone sends their voice to everyone who joined voice. Students join muted. Video: the host plus up to 6 participants (`MAX_PARTICIPANT_VIDEOS`); the camera button is disabled for students once 6 others show video. Cameras send 320×240 at 15 fps. A peer that leaves voice keeps receiving streams it already had (it doesn't play them), because removing a stream and adding the same one again doesn't reliably reach the receiver; a camera or device change keeps the state "on" and sends a new stream. An optional TURN server comes from `VITE_TURN_URLS`, `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL`.
- **Panel**: beside the page on screens at least 1200 px wide (sticky, open by default), otherwise above it behind a "Chat and voice" button with a count of new messages. Join voice, mute, camera, device choice, leave; tiles for cameras (the host's spans the panel); tabs for chat and people (with mic and camera state). Sound plays through hidden audio elements, also while the panel is collapsed.
- **Chat**: ephemeral, at most 500 entries per browser, at most 10 messages per peer in 10 seconds (more are dropped). The host can download the chat as CSV at any time, also after the session ended.
- **Presenter view**: "My camera" shows the instructor's camera in a corner, locally only (for a class that watches the projector over a video call). Voice and chat stay on the controls page, so the projector never plays the room's audio.
- **Ending**: when the session ends, every browser leaves the room (all peer connections close) and releases microphone and camera; the chat stays readable. Leaving the page (`pagehide`) also leaves the room, so the others see it at once.

## Acceptance (as tested)

`tests/e2e/liveAv.spec.ts` runs a host and three students in four browsers (Chromium's fake microphone and camera, real WebRTC on this machine, signalling through the local relay): everyone sees everyone, chat reaches all, every browser receives three live audio streams, every student sees the host's video playing, "Mute everyone" mutes a student who unmuted, and ending the session closes every connection while the chat stays readable. A second test checks the collapsed panel and its unread count on a phone. Multi-peer logic (host check by user id, flooding, mute all, leaving, failed streams) is unit-tested on a `MemoryHub` (`src/live/net/liveRoom.test.ts`), the devices in `src/live/av/localMedia.test.ts`, and the new session fields in `tests/rules/live.rules.test.ts`.
