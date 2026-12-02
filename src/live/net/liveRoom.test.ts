import { describe, expect, it } from 'vitest';
import { LiveRoom, roomAddress } from './liveRoom';
import { CONNECT_TIMEOUT_MS } from './media';
import { createMemoryTransport, MemoryHub } from './memoryTransport';
import { CHANNELS } from './protocol';

const SECRET = 'secret-123';
const HOST = 'user-teacher';
// Streams are opaque to Media; stand-ins are enough.
const fakeStream = (name: string) => ({ name }) as unknown as MediaStream;

/** A browser in the session's room; the host's user id is HOST. */
function peer(hub: MemoryHub, id: string, opts: { host?: boolean; userId?: string; secret?: string; clock?: { t: number } } = {}) {
  const userId = opts.userId ?? (opts.host ? HOST : `user-${id}`);
  const { roomId, password } = roomAddress('s1', opts.secret ?? SECRET);
  const net = createMemoryTransport(hub, id, userId).join(roomId, { password });
  const clock = opts.clock;
  const room = new LiveRoom(net, { name: id, host: !!opts.host }, [HOST], { tickMs: 0, ...(clock ? { now: () => clock.t } : {}) });
  const stream = fakeStream(id);
  return {
    net,
    room,
    stream,
    join: () => room.media.setLocal({ stream, mic: true, cam: false }),
    names: () => room.presence.list().map((p) => `${p.name}${p.host ? ' (host)' : ''}`),
    shown: () => room.media.list().map((r) => [r.peerId, (r.stream as unknown as { name: string } | null)?.name ?? null]),
  };
}

describe('LiveRoom', () => {
  it('everyone with the secret sees everyone else, the host recognised by user id', () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    peer(hub, 'bob');
    const outsider = peer(hub, 'eve', { secret: 'guessed' });
    expect(host.names()).toEqual(['ada', 'bob']);
    expect(ada.names()).toEqual(['teacher (host)', 'bob']);
    expect(outsider.names()).toEqual([]);
  });

  it('only the host user is a host, whatever name a peer claims', () => {
    const hub = new MemoryHub();
    peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    // A second tab of the host's browser shares the user id; a student calling themselves the teacher doesn't.
    peer(hub, 'teacher-tab2', { userId: HOST });
    const fake = peer(hub, 'teacher-fake');
    fake.net.channel(CHANNELS.hello).send({ name: 'teacher' });
    expect(ada.room.presence.list().map((p) => [p.id, p.host])).toEqual([
      ['teacher', true],
      ['teacher-tab2', true],
      ['teacher-fake', false],
    ]);
  });

  it('chat reaches everyone, with names and the host marked; invalid and unintroduced messages are dropped', () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    expect(host.room.chat.send('Welcome!')).toBe(true);
    expect(ada.room.chat.send('   ')).toBe(false);
    ada.room.chat.send('Hi');
    ada.net.channel(CHANNELS.chat).send({ text: 'x'.repeat(501) });
    expect(ada.room.chat.list().map((e) => [e.name, e.host, e.text, e.self])).toEqual([
      ['teacher', true, 'Welcome!', false],
      ['ada', false, 'Hi', true],
    ]);
    expect(host.room.chat.list().map((e) => e.text)).toEqual(['Welcome!', 'Hi']);

    // A peer whose hello never arrived (a different room's client) is not shown.
    createMemoryTransport(hub, 'ghost').join(roomAddress('s1', SECRET).roomId, { password: SECRET }).channel(CHANNELS.chat).send({ text: 'boo' });
    expect(host.room.chat.list().map((e) => e.text)).toEqual(['Welcome!', 'Hi']);
  });

  it('drops a flood of messages from one peer', () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    for (let i = 0; i < 15; i++) ada.room.chat.send(`spam ${i}`);
    expect(host.room.chat.list()).toHaveLength(10);
  });

  it('mute all is obeyed only when it comes from the host', () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    const bob = peer(hub, 'bob');
    let muted = 0;
    ada.room.events.on('mutedByHost', () => muted++);
    bob.room.muteAll();
    expect(muted).toBe(0);
    host.room.muteAll();
    expect(muted).toBe(1);
  });

  it('accepts hosts registered later (another host window)', () => {
    const hub = new MemoryHub();
    const ada = peer(hub, 'ada');
    peer(hub, 'laptop', { userId: 'user-laptop' });
    expect(ada.names()).toEqual(['laptop']);
    ada.room.setHostIds([HOST, 'user-laptop']);
    expect(ada.names()).toEqual(['laptop (host)']);
  });

  it('voice goes to everyone who joined A/V, and leaving ends it for everyone', () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    const bob = peer(hub, 'bob');
    host.join();
    ada.join();
    expect(host.room.media.sendingTo()).toEqual(['ada']); // bob hasn't joined A/V
    bob.join();
    [host, ada, bob].forEach((p) => p.room.media.tick());
    expect(host.room.media.sendingTo()).toEqual(['ada', 'bob']);
    expect(bob.shown()).toEqual([
      ['teacher', 'teacher'],
      ['ada', 'ada'],
    ]);
    expect(ada.room.media.peerStates().get('teacher')).toEqual({ on: true, sending: true, mic: true, cam: false });

    // The session ends: the host leaves, and so do the students.
    host.room.leave();
    expect(ada.names()).toEqual(['bob']);
    expect(ada.shown()).toEqual([['bob', 'bob']]);
    ada.room.leave();
    expect(ada.names()).toEqual([]);
    expect(ada.shown()).toEqual([]);
    bob.room.leave();
    expect(bob.names()).toEqual([]);
    expect(bob.room.chat.list()).toEqual([]);
    expect(() => bob.room.leave()).not.toThrow();
  });

  it('keeps sending to a peer that left voice, and shows it nothing until it rejoins', () => {
    const hub = new MemoryHub();
    const ada = peer(hub, 'ada');
    const bob = peer(hub, 'bob');
    ada.join();
    bob.join();
    bob.room.media.setLocal(null);
    expect(ada.room.media.sendingTo()).toEqual(['bob']);
    expect(ada.shown()).toEqual([]);
    expect(bob.shown()).toEqual([]);
    // Back in voice, Bob plays the stream he already has (Ada doesn't send it again).
    bob.room.media.setLocal({ stream: fakeStream('bob-2'), mic: true, cam: false });
    expect(bob.shown()).toEqual([['ada', 'ada']]);
    expect(ada.shown()).toEqual([['bob', 'bob-2']]);
  });

  it('a camera change keeps the voice connection: the new stream replaces the old one', async () => {
    const hub = new MemoryHub();
    const ada = peer(hub, 'ada');
    const bob = peer(hub, 'bob');
    ada.join();
    bob.join();
    ada.room.media.setLocal({ stream: fakeStream('ada-cam'), mic: true, cam: true });
    expect(bob.shown()).toEqual([['ada', 'ada-cam']]);
    expect(bob.room.media.list()[0]).toMatchObject({ cam: true });
  });

  it('lets listen-only peers hear others without sending', () => {
    const hub = new MemoryHub();
    const ada = peer(hub, 'ada');
    const bob = peer(hub, 'bob');
    ada.room.media.setLocal({ stream: null, mic: false, cam: false });
    bob.join();
    expect(ada.room.media.sendingTo()).toEqual([]);
    expect(ada.shown()).toEqual([['bob', 'bob']]);
    expect(bob.shown()).toEqual([['ada', null]]);
  });

  it('reports a peer as failed when its stream never arrives', () => {
    const hub = new MemoryHub();
    const clock = { t: 0 };
    const ada = peer(hub, 'ada', { clock });
    const bob = peer(hub, 'bob', { clock });
    ada.join();
    // Bob claims to send, but nothing gets through (as on a network that blocks WebRTC media).
    bob.net.channel(CHANNELS.av).send({ on: true, sending: true, mic: true, cam: false });
    expect(ada.room.media.list()[0]).toMatchObject({ peerId: 'bob', stream: null, failed: false });
    clock.t = CONNECT_TIMEOUT_MS + 1;
    ada.room.media.tick();
    expect(ada.room.media.list()[0]).toMatchObject({ peerId: 'bob', failed: true });
  });

  it('hands go up in order, newcomers learn them, and only the host lowers them', async () => {
    const hub = new MemoryHub();
    const clock = { t: 0 };
    const host = peer(hub, 'teacher', { host: true, clock });
    const ada = peer(hub, 'ada', { clock });
    const bob = peer(hub, 'bob', { clock });
    await Promise.resolve();
    bob.room.hands.raise(true);
    clock.t = 5;
    ada.room.hands.raise(true);
    expect([...host.room.hands.list()]).toEqual([
      ['bob', 0],
      ['ada', 5],
    ]);
    // A host window that joins later sees the raised hands (in the order they reach it).
    const late = peer(hub, 'teacher-tab2', { userId: HOST, clock });
    expect([...late.room.hands.list().keys()].sort()).toEqual(['ada', 'bob']);

    // A student can't lower others' hands.
    ada.net.channel(CHANNELS.control).send({ kind: 'lowerHands' });
    expect(bob.room.hands.mine()).toBe(true);
    // The host lowers one, then all.
    host.room.lowerHands(['bob']);
    expect([bob.room.hands.mine(), ada.room.hands.mine()]).toEqual([false, true]);
    expect([...host.room.hands.list().keys()]).toEqual(['ada']);
    host.room.lowerHands();
    expect(ada.room.hands.mine()).toBe(false);
    expect(host.room.hands.list().size).toBe(0);
  });

  it("shows a host's shared screen to everyone, also to newcomers, and ignores students' screens", () => {
    const hub = new MemoryHub();
    const host = peer(hub, 'teacher', { host: true });
    const ada = peer(hub, 'ada');
    const screen = fakeStream('screen');
    host.room.screen.share(screen);
    const seen = (p: ReturnType<typeof peer>) => {
      const r = p.room.screen.current();
      return r && [r.peerId, (r.stream as unknown as { name: string } | null)?.name ?? null];
    };
    expect(seen(ada)).toEqual(['teacher', 'screen']);
    // Not in voice, and the screen isn't mistaken for the host's camera.
    expect(ada.shown()).toEqual([]);
    const bob = peer(hub, 'bob');
    expect(seen(bob)).toEqual(['teacher', 'screen']);

    // A student claiming to share is ignored.
    const eve = peer(hub, 'eve');
    eve.net.channel(CHANNELS.screen).send({ sharing: true });
    eve.net.sendStream(fakeStream('fake'), ['ada'], 'screen');
    expect(seen(ada)).toEqual(['teacher', 'screen']);

    host.room.screen.share(null);
    expect(seen(ada)).toBeNull();
    expect(seen(bob)).toBeNull();
  });
});
