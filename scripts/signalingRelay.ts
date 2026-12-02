// A local signalling relay for live voice, video and chat (Trystero's ws-relay). The end-to-end
// tests start it and build the app with VITE_SIGNALING_URLS pointing here, so browsers find each
// other without the public relays. Also handy for trying it by hand:
//   npm run signaling            (ws://127.0.0.1:8787)
//   VITE_SIGNALING_URLS=ws://127.0.0.1:8787 npm run dev
import { createWsRelayServer } from '@trystero-p2p/ws-relay/server';

const port = Number(process.env.SIGNALING_PORT ?? 8787);
const server = createWsRelayServer({ host: '127.0.0.1', port });
await server.ready;
console.log(`signalling relay on ws://127.0.0.1:${port}`);

const stop = () => void server.close().then(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
