import { useState } from 'preact/hooks';
import type { Level } from '../core/bots';
import { t } from '../core/messages';
import { BOTS, endGame, gameTitle, ME, offlineGame, startGame, view, type OfflineSetup } from '../core/offline';
import { closeSheet, go, openSheet, replace } from '../core/router';
import { Sheet } from './common';

const KEY = 'rungly.offline.setup';
const LEVELS: Level[] = ['easy', 'normal', 'hard'];
const TARGETS: [number, string][] = [[200, '200'], [500, '500'], [1000, '1000'], [0, t('oneRound')]];

function lastSetup(): OfflineSetup {
  try { return { bots: 2, level: 'normal', target: 500, quick: false, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<OfflineSetup>) }; }
  catch { return { bots: 2, level: 'normal', target: 500, quick: false }; }
}

/** A bot's mark: a small robot face (on chips and in lists). */
export function BotMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="bot-mark">
      <rect x="4" y="7" width="16" height="12" rx="3" /><path d="M12 7V4" /><circle cx="9" cy="13" r="1" fill="currentColor" /><circle cx="15" cy="13" r="1" fill="currentColor" />
    </svg>
  );
}

/** Play with bots: how many, how good, how long. Deal starts the game (or asks to replace the saved one). */
export function BotSetupSheet() {
  const [setup, setSetup] = useState<OfflineSetup>(lastSetup);
  const set = (part: Partial<OfflineSetup>) => setSetup({ ...setup, ...part });
  const start = () => {
    try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* not kept */ }
    if (offlineGame.value) { pending = setup; openSheet('replace-bots'); return; }
    startGame(setup);
    closeSheet();
    setTimeout(() => go('#/offline'), 0);
  };
  return (
    <Sheet title={t('playWithBots')}>
      <div class="field">
        <span class="label">{t('bots')}</span>
        <div class="choices three" role="radiogroup" aria-label={t('bots')}>
          {[1, 2, 3].map((n) => <button type="button" key={n} class="choice" role="radio" aria-checked={setup.bots === n} onClick={() => set({ bots: n })}>{n}</button>)}
        </div>
        <div class="bot-row" aria-hidden="true">
          <span class="chip">{t('you')}</span>
          {BOTS.slice(0, setup.bots).map((b, i) => <span key={b.uid} class={`chip bot b${i + 1}`}><BotMark size={18} />{b.name}</span>)}
        </div>
      </div>
      <div class="field">
        <span class="label">{t('level')}</span>
        <div class="choices three" role="radiogroup" aria-label={t('level')}>
          {LEVELS.map((l) => <button type="button" key={l} class="choice text" role="radio" aria-checked={setup.level === l} onClick={() => set({ level: l })}>{t(l)}</button>)}
        </div>
        <span class="note level-note">{t(`${setup.level}Note`)}</span>
      </div>
      <div class="field">
        <span class="label">{t('playTo')}</span>
        <div class="choices" role="radiogroup" aria-label={t('playTo')}>
          {TARGETS.map(([v, label]) => <button type="button" key={v} class={'choice' + (v === 0 ? ' text' : '')} role="radio" aria-checked={setup.target === v} onClick={() => set({ target: v })}>{label}</button>)}
        </div>
      </div>
      <label class="check">
        <span class="two-line">{t('quickBots')}<span class="note">{t('quickBotsHint')}</span></span>
        <input type="checkbox" checked={setup.quick} onChange={(e) => set({ quick: e.currentTarget.checked })} />
      </label>
      <button type="button" class="btn primary" onClick={start}>{t('dealBots')}</button>
      <p class="note" style={{ textAlign: 'center', marginTop: '-8px' }}>{t('botsNote')}</p>
    </Sheet>
  );
}

let pending: OfflineSetup | null = null;

/** Deal on a new game while one is saved: one game at a time. */
export function ReplaceBotsSheet() {
  const g = offlineGame.value;
  const replaceGame = () => {
    if (pending) startGame(pending);
    pending = null;
    closeSheet();
    setTimeout(() => go('#/offline'), 0);
  };
  return (
    <Sheet title={t('replaceAsk')}>
      {g && <p class="muted">{t('replaceInfo', { names: gameTitle(g) })}</p>}
      <button type="button" class="btn primary" onClick={replaceGame}>{t('replaceConfirm')}</button>
      <button type="button" class="btn ghost" onClick={closeSheet}>{t('cancel')}</button>
    </Sheet>
  );
}

export function EndGameSheet() {
  const end = () => { endGame(); closeSheet(); setTimeout(() => replace('#/'), 0); };
  return (
    <Sheet title={t('endGameAsk')}>
      <p class="muted">{t('endGameInfo')}</p>
      <button type="button" class="btn danger" onClick={end}>{t('endGame')}</button>
      <button type="button" class="btn ghost" onClick={closeSheet}>{t('cancel')}</button>
    </Sheet>
  );
}

/** The saved game with bots, as a card in the rooms list. */
export function OfflineCard() {
  const g = offlineGame.value;
  if (!g) return null;
  const v = view(g);
  const round = v.table.round;
  const mine = round?.status === 'playing' && round.turn === ME;
  const you = v.table.seats.find((s) => s.uid === ME)?.total ?? 0;
  const best = Math.max(...v.table.seats.map((s) => s.total));
  return (
    <button type="button" class={'room-card' + (mine ? ' turn' : '')} onClick={() => go('#/offline')}>
      <span class="info">
        <span class="name">{v.table.room.name}</span>
        <span class="muted bot-line">
          {v.table.seats.filter((s) => s.uid !== ME).map((s, i) => <span key={s.uid} class={`mini-bot b${i + 1}`}><BotMark size={14} /></span>)}
          {t('botGameLine', { level: t(g.setup.level), n: round?.number ?? 1, you, best })}
        </span>
      </span>
      <span class={'pill' + (mine ? ' turn' : '')}>{mine ? t('yourTurn') : round?.status === 'playing' ? t('playing') : t('roundOver')}</span>
    </button>
  );
}

/** The bot button for the rooms list and the sign-in screen. */
export function PlayWithBots({ primary, label }: { primary?: boolean; label?: string }) {
  return (
    <button type="button" class={'btn' + (primary ? ' primary' : '')} onClick={() => openSheet('bots')}>
      <BotMark size={22} />{label ?? t('playWithBots')}
    </button>
  );
}
