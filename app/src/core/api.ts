import { auth } from './firebase';
import type { HistoryView, MoveType, NotifyEvent, Powers, Profile, RoomListItem, RoomState } from './types';

const base = (import.meta.env.VITE_API_BASE ?? './api/v1/').replace(/\/?$/, '/');

/** An API refusal: `reason` is the server's short code (docs/backend.md), translated by the screens. */
export class ApiError extends Error {
  constructor(public status: number, public reason: string, public data: Record<string, unknown> = {}) {
    super(reason);
  }
}

async function call<T>(method: 'GET' | 'POST', endpoint: string, body?: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new ApiError(401, 'unauthorized');
  const token = await user.getIdToken();
  let response: Response;
  try {
    response = await fetch(base + endpoint, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'offline');
  }
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new ApiError(response.status, String(data.error ?? 'server_error'), data);
  return data as T;
}

export const api = {
  me: () => call<Profile>('GET', 'me.php'),
  profile: (input: { name?: string; emoji?: string | null; notify?: Partial<Record<NotifyEvent, boolean>> }) => call<Profile>('POST', 'profile.php', input),
  pushRegister: (token: string, lang: string) => call<{ registered: boolean }>('POST', 'push-register.php', { token, lang }),
  pushUnregister: (token: string) => call<{ registered: boolean }>('POST', 'push-unregister.php', { token }),
  rooms: () => call<{ rooms: RoomListItem[] }>('GET', 'rooms.php'),
  room: (code: string) => call<RoomState & { history: HistoryView; cart?: Powers }>('GET', `room.php?code=${encodeURIComponent(code)}`),
  create: (input: Record<string, unknown>) => call<RoomState>('POST', 'room-create.php', input),
  join: (code: string) => call<RoomState>('POST', 'room-join.php', { code }),
  leave: (code: string) => call<RoomState>('POST', 'room-leave.php', { code }),
  deal: (code: string) => call<RoomState>('POST', 'round-start.php', { code }),
  stop: (code: string) => call<RoomState>('POST', 'round-end.php', { code }),
  move: (code: string, move_no: number, move: { type: MoveType; source?: string; slot?: number; slot2?: number; index?: number; target?: string }) =>
    call<RoomState>('POST', 'move.php', { code, move_no, ...move }),
  /** Powerful mode: the powerup picks, bought at the next deal; Look at the other racks, once. */
  cart: (code: string, cart: Partial<Powers>) => call<{ cart: Powers }>('POST', 'cart.php', { code, cart }),
  look: (code: string) => call<{ racks: Record<string, number[]>; powers: Powers }>('POST', 'look.php', { code }),
  deleteAccount: () => call<{ deleted: boolean }>('POST', 'account-delete.php'),
};

/** Room codes are 12 letters and digits; spaces and dashes are ignored. */
export function cleanCode(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function prettyCode(code: string): string {
  return code.replace(/(.{4})(?=.)/g, '$1 ');
}