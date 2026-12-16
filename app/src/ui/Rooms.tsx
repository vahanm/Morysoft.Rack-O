import { useState } from 'preact/hooks';
import { api, ApiError, cleanCode } from '../core/api';
import { t } from '../core/messages';
import { closeSheet, go, openSheet, replace, sheet } from '../core/router';
import { offlineGame } from '../core/offline';
import { online, rooms } from '../core/session';
import { applyUpdate, noticeHidden, updateReady, updateState } from '../core/update';
import type { RoomListItem } from '../core/types';
import { BotSetupSheet, OfflineCard, PlayWithBots, ReplaceBotsSheet } from './Bots';
import { ErrorBox, Icon, Sheet } from './common';
import { QrScanner, canScan } from './Qr';

function status(r: RoomListItem): string {
  if (r.my_turn) return t('yourTurn');
  if (r.status === 'playing') return t('playing');
  if (r.status === 'between_rounds') return t('roundOver');
  return t('waiting');
}

export function Rooms({ current }: { current?: string } = {}) {
  const list = rooms.value;
  const off = !online.value;
  return (
    <main class="screen rooms-screen">
      <header class="bar">
        <div class="title"><h1>{t('appName')}</h1></div>
        <button type="button" class="icon-btn" aria-label={t('howToPlay')} onClick={() => go('#/rules')}><Icon name="help" /></button>
        <button type="button" class="icon-btn" aria-label={t('settings')} onClick={() => go('#/settings')}><Icon name="gear" /></button>
      </header>
      {updateReady.value !== null && !noticeHidden.value && (
        <div class="update-notice" role="status">
          <span>{updateState.value === 'failed' ? t('updateFailed') : t('updateReady')}</span>
          <button type="button" class="btn primary small" disabled={updateState.value === 'updating'} onClick={applyUpdate}>
            {updateState.value === 'updating' ? t('updating') : t('update')}
          </button>
          <button type="button" class="icon-btn" aria-label={t('later')} onClick={() => { noticeHidden.value = true; }}><Icon name="close" /></button>
        </div>
      )}
      {off && <p class="offline-banner" role="status"><Icon name="offline" />{t('offlineBanner')}</p>}
      <div class="row">
        <button type="button" class="btn primary" disabled={off} onClick={() => openSheet('new-room')}><Icon name="plus" />{t('newRoom')}</button>
        <button type="button" class="btn" disabled={off} onClick={() => openSheet('join')}><Icon name="enter" />{t('joinWithCode')}</button>
      </div>
      <PlayWithBots primary={off} />
      {offlineGame.value && (
        <>
          <h2>{t('onThisDevice')}</h2>
          <OfflineCard />
        </>
      )}
      <h2>{t('yourRooms')}</h2>
      {list === null ? <p class="muted">{off ? t('err_offline') : t('loading')}</p>
        : list.length === 0 ? <p class="empty">{t('noRooms')}</p>
        : (
          <div class={'list' + (off ? ' stale' : '')}>
            {list.map((r) => (
              <button type="button" key={r.code} class={'room-card' + (r.my_turn ? ' turn' : '') + (current === r.code ? ' current' : '')}
                aria-current={current === r.code ? 'page' : undefined} onClick={() => go(`#/room/${r.code}`)}>
                <span class="info">
                  <span class="name">{r.name}</span>
                  <span class="muted">{t('playersCount', { n: r.players, max: r.max_players ?? 4 })}</span>
                </span>
                <span class={'pill' + (r.my_turn ? ' turn' : '')}>{status(r)}</span>
              </button>
            ))}
          </div>
        )}
      <span class="spacer" />
      <p class="small" style={{ textAlign: 'center' }}>{offlineGame.value ? t('botsKeptHere') : ''}</p>
      <p class="banner">{t('testBuild', { v: __APP_VERSION__ })}</p>
      {sheet.value === 'new-room' && <NewRoomSheet />}
      {sheet.value === 'join' && <JoinSheet />}
      {sheet.value === 'bots' && <BotSetupSheet />}
      {sheet.value === 'replace-bots' && <ReplaceBotsSheet />}
    </main>
  );
}
function NewRoomSheet() {
  const [name, setName] = useState(t('defaultRoomName'));
  const [target, setTarget] = useState(500);
  const [mode, setMode] = useState<'classic' | 'powerful'>('classic');
  const [show, setShow] = useState({ show_drawn: false, show_discards: false, show_scores: false, show_racks: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const targets: [number, string][] = [[200, '200'], [500, '500'], [1000, '1000'], [0, t('oneRound')]];
  const create = async () => {
    setBusy(true); setError(null);
    try {
      const state = await api.create({ name: name.trim() || t('defaultRoomName'), target_score: target, max_players: 4, mode, ...show });
      closeSheet();
      setTimeout(() => go(`#/room/${state.table.room.code}`), 0);
    } catch (e) {
      setError(e instanceof ApiError ? e.reason : 'generic');
    } finally { setBusy(false); }
  };
  const box = (key: keyof typeof show, label: string) => (
    <label class="check">{label}<input type="checkbox" checked={show[key]} onChange={(e) => setShow({ ...show, [key]: e.currentTarget.checked })} /></label>
  );
  return (
    <Sheet title={t('newRoom')}>
      <div class="field">
        <label for="room-name">{t('roomName')}</label>
        <input id="room-name" class="input" maxLength={60} value={name} onInput={(e) => setName(e.currentTarget.value)} />
      </div>
      <div class="field">
        <span class="label">{t('modeLabel')}</span>
        <div class="choices" role="radiogroup" aria-label={t('modeLabel')} style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          {(['classic', 'powerful'] as const).map((m) => (
            <button type="button" key={m} class="choice" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{m === 'classic' ? t('modeClassic') : t('modePowerful')}</button>
          ))}
        </div>
        {mode === 'powerful' && <span class="note">{t('modeHint')}</span>}
      </div>
      <div class="field">
        <span class="label">{t('playTo')}</span>
        <div class="choices" role="radiogroup" aria-label={t('playTo')}>
          {targets.map(([v, label]) => (
            <button type="button" key={v} class="choice" role="radio" aria-checked={target === v} onClick={() => setTarget(v)}>{label}</button>
          ))}
        </div>
        <span class="note">{t('playToHint')}</span>
      </div>
      <div class="field" style={{ gap: 0 }}>
        <span class="label">{t('everyoneSees')}</span>
        {box('show_drawn', t('showDrawn'))}
        {box('show_discards', t('showDiscards'))}
        {box('show_scores', t('showScores'))}
        {box('show_racks', t('showRacks'))}
        <span class="note">{t('racksAtEnd')}</span>
      </div>
      <ErrorBox reason={error} />
      <button type="button" class="btn primary" disabled={busy} onClick={create}>{t('createRoom')}</button>
    </Sheet>
  );
}

export async function joinRoom(code: string): Promise<string | null> {
  try {
    const state = await api.join(code);
    return state.table.room.code;
  } catch (e) {
    throw e instanceof ApiError ? e.reason : 'generic';
  }
}

function JoinSheet() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const joinCode = async (text: string) => {
    const clean = cleanCode(text);
    if (clean.length !== 12) { setError('room_not_found'); return; }
    setBusy(true); setError(null);
    try {
      const joined = await joinRoom(clean);
      closeSheet();
      setTimeout(() => go(`#/room/${joined}`), 0);
    } catch (reason) { setError(String(reason)); } finally { setBusy(false); }
  };
  const submit = (e: Event) => { e.preventDefault(); void joinCode(code); };
  return (
    <Sheet title={t('joinTitle')}>
      <form class="list" onSubmit={submit}>
        <div class="field">
          <label for="join-code">{t('roomCode')}</label>
          <input id="join-code" class="input code" autocomplete="off" autocapitalize="characters" spellcheck={false} value={code}
            onInput={(e) => setCode(e.currentTarget.value)} />
          <span class="note">{t('codeHint')}</span>
        </div>
        {canScan() && !scanning && <button type="button" class="btn" onClick={() => setScanning(true)}><Icon name="qr" />{t('scanQr')}</button>}
        {scanning && <QrScanner onCode={(found) => { setScanning(false); setCode(found); void joinCode(found); }} onFail={() => { setScanning(false); setError('no_camera'); }} />}
        <ErrorBox reason={error} />
        <button type="submit" class="btn primary" disabled={busy}>{t('join')}</button>
        <p class="note">{t('joinMidRound')}</p>
      </form>
    </Sheet>
  );
}

/** #/join/{code}: an invite link. Signed in: join and open the room. */
export function JoinLink({ code }: { code: string }) {
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  if (!started) {
    setStarted(true);
    joinRoom(cleanCode(code)).then((joined) => replace(`#/room/${joined}`)).catch((reason) => setError(String(reason)));
  }
  return (
    <main class="screen center">
      {error ? (
        <>
          <ErrorBox reason={error} />
          <button type="button" class="btn" onClick={() => replace('#/')}>{t('backToRooms')}</button>
        </>
      ) : <p class="muted">{t('loading')}</p>}
    </main>
  );
}