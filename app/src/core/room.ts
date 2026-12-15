import { signal } from '@preact/signals';
import { onValue } from 'firebase/database';
import { api, ApiError } from './api';
import { live } from './firebase';
import { dealNext, move as offlineMove, OFFLINE, watch } from './offline';
import { user } from './session';
import type { HandView, HistoryView, Powers, RoomState, TableView } from './types';

// The open room: the API's answer first, then the live channel (table for everyone, the player's own hand).
export const table = signal<TableView | null>(null);
export const hand = signal<HandView | null>(null);
export const history = signal<HistoryView | null>(null);
/** Powerful rooms: my powerup picks, bought at the next deal (the server keeps them for the rounds after). */
export const cart = signal<Powers | null>(null);
export const roomError = signal<string | null>(null);
export const busy = signal(false);
export const notice = signal<string | null>(null);

let openCode: string | null = null;
let stops: (() => void)[] = [];

function apply(state: RoomState): void {
  const current = table.value?.round;
  const next = state.table.round;
  // Never step back: a slower answer or live update older than what is shown is ignored.
  if (current && next && current.number === next.number && next.move_no < current.move_no && table.value?.room.code === state.table.room.code) return;
  table.value = state.table;
  hand.value = state.hand;
}

export function openRoom(code: string): void {
  if (openCode === code) return;
  closeRoom();
  openCode = code;
  if (code === OFFLINE) {
    stops.push(watch((state) => { table.value = state.table; hand.value = state.hand; history.value = state.history; roomError.value = null; }));
    return;
  }
  const uid = user.value?.uid;
  if (!uid) return;
  void refresh();
  stops.push(onValue(live(`rooms/${code}/table`), (snap) => {
    if (snap.exists() && openCode === code) apply({ table: snap.val() as TableView, hand: hand.value });
  }, () => undefined));
  stops.push(onValue(live(`hands/${code}/${uid}`), (snap) => {
    if (openCode === code) hand.value = (snap.val() as HandView | null) ?? null;
  }, () => undefined));
}

export async function refresh(): Promise<void> {
  const code = openCode;
  if (!code || code === OFFLINE) return;
  try {
    const state = await api.room(code);
    if (openCode !== code) return;
    table.value = state.table;
    hand.value = state.hand;
    history.value = state.history;
    cart.value = state.cart ?? null;
    roomError.value = null;
  } catch (e) {
    if (openCode === code) roomError.value = e instanceof ApiError ? e.reason : 'server_error';
  }
}

export function closeRoom(): void {
  stops.forEach((stop) => stop());
  stops = [];
  openCode = null;
  table.value = null;
  hand.value = null;
  history.value = null;
  cart.value = null;
  roomError.value = null;
}

/** Moves and deals go to the server, or to the game on this device. */
export const play = {
  move: (code: string, moveNo: number, m: Parameters<typeof api.move>[2]) =>
    code === OFFLINE ? offlineMove(moveNo, m as Parameters<typeof offlineMove>[1]) : api.move(code, moveNo, m),
  deal: (code: string) => (code === OFFLINE ? dealNext() : api.deal(code)),
};

/** Runs one API action for the open room; a stale move refreshes the table and says so. */
export async function act(run: () => Promise<RoomState>): Promise<boolean> {
  if (busy.value) return false;
  busy.value = true;
  notice.value = null;
  try {
    apply(await run());
    if (table.value?.round?.status !== 'playing') void refresh();
    return true;
  } catch (e) {
    const reason = e instanceof ApiError ? e.reason : (e as { reason?: string }).reason ?? 'server_error';
    // Someone else dealt the next round a moment earlier: show it, not an error.
    if (reason === 'round_in_play') { await refresh(); return false; }
    notice.value = reason;
    if (reason === 'stale_move' || reason === 'not_your_turn') await refresh();
    return false;
  } finally {
    busy.value = false;
  }
}