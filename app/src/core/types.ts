// The views the API answers with and PHP writes to the live channel (server/api/private/live.php).
export interface Seat { uid: string; seat: number; name: string; emoji: string | null; total: number }
export interface RoundPlayer { cards: number; score?: number; rack?: number[] }
export interface RoundView {
  number: number;
  status: 'playing' | 'won' | 'ended';
  move_no: number;
  turn: string | null;
  winner: string | null;
  deck_size: number;
  deck_count: number;
  discard_top: number | null;
  has_drawn: boolean;
  players: Record<string, RoundPlayer>;
  drawn?: number;
  discards?: number[];
  /** The last move's kind, without cards (the other phones show it). */
  last_move?: { uid: string; type: 'draw' | 'swap' | 'discard'; source: 'deck' | 'bottom' | 'drawn' | 'discard' | null };
  /** When the round is over: each player's turns (moves that end a turn), and who plays first in the next round. */
  turns?: Record<string, number>;
  next_first?: string;
}
export interface TableView {
  room: {
    code: string; name: string; organizer: string; max_players: number; target_score: number; closed: boolean;
    settings: Record<string, boolean>;
  };
  seats: Seat[];
  match: { number: number; winner: string | null } | null;
  round: RoundView | null;
}
export interface HandView { cards: number[]; score: number; drawn: number | null }
export interface RoomState { table: TableView; hand: HandView | null }
export interface HistoryView {
  players: Record<string, { name: string | null; emoji: string | null; left: boolean; deleted: boolean }>;
  matches: {
    number: number; winner: string | null; totals: Record<string, number>;
    rounds: { number: number; status: string; winner: string | null; scores: Record<string, number> }[];
  }[];
}
export interface RoomListItem {
  code: string; name: string; organizer: boolean; players: number; max_players?: number;
  status: 'lobby' | 'playing' | 'between_rounds'; my_turn: boolean;
}
/** The push notification switches, kept for the account (docs/push.md). */
export type NotifyEvent = 'turn' | 'round' | 'results' | 'joined';
export interface Profile { uid: string; name: string; emoji: string | null; notify?: Record<NotifyEvent, boolean> }