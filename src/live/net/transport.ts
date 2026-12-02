// The only networking API the rest of the app sees. Adapters: Trystero (P2P, trysteroTransport.ts)
// and memory (tests). Nothing outside src/live/net/ imports Trystero (ESLint enforces it).

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Who sent something: the browser tab (`peerId`) and the verified user behind it (`userId`, the same in all their tabs). */
export interface Sender {
  peerId: string;
  userId: string;
}

export interface Channel<T extends Json> {
  /** Sends to all peers, or only to `to`. An empty `to` sends nothing. */
  send(data: T, to?: readonly string[]): void;
  /** Incoming data is `unknown`: peers are untrusted, so validate before use. */
  subscribe(handler: (data: unknown, from: Sender) => void): () => void;
}

/** What a stream carries: someone's microphone and camera, or the host's shared screen. */
export type StreamKind = 'av' | 'screen';

/** Why connecting went wrong: no signalling relay reachable, or a peer that couldn't be reached directly. */
export type NetProblem = 'relay' | 'peer';

export interface NetRoom {
  /** Our own ids; known once the identity is ready. */
  self(): Promise<Sender>;
  channel<T extends Json>(name: string): Channel<T>;
  peers(): string[];
  /** Also called immediately for every peer already connected, so late subscribers miss nobody. */
  onPeerJoin(handler: (peerId: string) => void): () => void;
  onPeerLeave(handler: (peerId: string) => void): () => void;
  /** Starts sending a local stream to these peers, tagged with its kind ('av' by default). */
  sendStream(stream: MediaStream, to: readonly string[], kind?: StreamKind): void;
  /** Stops sending it to these peers. Receivers are not told; they decide what to play themselves. */
  stopStream(stream: MediaStream, to: readonly string[]): void;
  /** A peer started sending us a stream (a new one of a kind replaces its previous one). The kind is the sender's claim. */
  onPeerStream(handler: (stream: MediaStream, peerId: string, kind: StreamKind) => void): () => void;
  onProblem(handler: (problem: NetProblem) => void): () => void;
  leave(): void;
}

export interface Transport {
  /**
   * Joins a room. Only peers that join with the same password can connect (Trystero encrypts
   * the signalling with it). Create every channel synchronously right after joining: Trystero
   * doesn't hold messages for channels that don't exist yet.
   */
  join(roomId: string, opts: { password: string }): NetRoom;
}
