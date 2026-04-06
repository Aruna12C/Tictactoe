import { Client, Session, Socket } from '@heroiclabs/nakama-js';

const client = new Client(
  import.meta.env.VITE_NAKAMA_SERVER_KEY ?? 'defaultkey',
  import.meta.env.VITE_NAKAMA_HOST ?? '127.0.0.1',
  import.meta.env.VITE_NAKAMA_PORT ?? '7350',
  import.meta.env.VITE_NAKAMA_USE_SSL === 'true'
);

let _session: Session | null = null;
let _socket: Socket | null = null;

export async function authenticateDevice(deviceId: string): Promise<Session> {
  _session = await client.authenticateDevice(deviceId, true, deviceId.slice(0, 12));
  return _session;
}

export async function connectSocket(): Promise<Socket> {
  if (!_session) throw new Error('Not authenticated');
  _socket = client.createSocket();
  await _socket.connect(_session, true);
  return _socket;
}

export async function joinMatchmaker(mode: 'classic' | 'timed' = 'classic') {
  if (!_socket) throw new Error('Socket not connected');
  return _socket.addMatchmaker('*', 2, 2, { mode });
}

export async function createPrivateMatch(mode: 'classic' | 'timed' = 'classic') {
  if (!_session) throw new Error('Not authenticated');
  const res = await client.rpcGet(_session, 'create_private_match', `{"mode":"${mode}"}`);
  return (res.payload as any).matchId as string;
}

export async function joinMatch(matchId: string) {
  if (!_socket) throw new Error('Socket not connected');
  return _socket.joinMatch(matchId);
}

export async function sendMove(matchId: string, position: number) {
  if (!_socket) throw new Error('Socket not connected');
  const data = new TextEncoder().encode(JSON.stringify({ position }));
  await _socket.sendMatchState(matchId, 1 /* OpCode.MOVE */, data);
}

export async function getLeaderboard() {
  if (!_session) throw new Error('Not authenticated');
  return client.rpcGet(_session, 'get_leaderboard', '');
}

export { client, _session as session, _socket as socket };