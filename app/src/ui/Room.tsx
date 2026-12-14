import { useEffect, useState } from 'preact/hooks';
import { api, prettyCode } from '../core/api';
import { errorText, t } from '../core/messages';
import { runLength } from '../core/rack';
import { act, busy, closeRoom, hand, history, notice, openRoom, refresh, roomError, table } from '../core/room';
import { closeSheet, go, openSheet, replace, sheet } from '../core/router';
import { user } from '../core/session';
import type { RoundView, Seat, TableView } from '../core/types';
import { Avatar, ErrorBox, Icon, Sheet } from './common';
import { Rack } from './Rack';

const nameOf = (tbl: TableView, uid: string | null, me: string) =>
  uid === me ? t('you') : tbl.seats.find((s) => s.uid === uid)?.name ?? history.value?.players[uid ?? '']?.name ?? t('deletedPlayer');

export function Room({ code }: { code: string }) {
  useEffect(() => { openRoom(code); return closeRoom; }, [code]);
  const tbl = table.value;
  const me = user.value?.uid ?? '';
  if (roomError.value) {
    return (
      <main class="screen center">
        <ErrorBox reason={roomError.value} />
        <button type="button" class="btn" onClick={() => replace('#/')}>{t('backToRooms')}</button>
      </main>
    );
  }
  if (!tbl) return <main class="screen center"><p class="muted">{t('loading')}</p></main>;
  const round = tbl.round;
  return (
    <main class="screen">
      <header class="bar">
        <button type="button" class="icon-btn" aria-label={t('back')} onClick={() => go('#/')}><Icon name="back" /></button>
        <div class="title">
          <h1>{tbl.room.name}</h1>
          <span class="small">{t('playToN', { n: tbl.room.target_score })}{round ? ` · ${t('round')} ${round.number}` : ''}</span>
        </div>
        {tbl.match && <button type="button" class="icon-btn" aria-label={t('scores')} onClick={() => { void refresh(); openSheet('scores'); }}><Icon name="chart" /></button>}
      </header>
      {round === null ? <Lobby tbl={tbl} me={me} />
        : round.status === 'playing' ? <Table tbl={tbl} round={round} me={me} />
        : <RoundOver tbl={tbl} round={round} me={me} />}
      {notice.value && <div class="toast" role="status">{notice.value === 'stale_move' ? t('moveTooLate') : errorText(notice.value)}</div>}
      {sheet.value === 'scores' && <ScoresSheet tbl={tbl} me={me} />}
      {sheet.value === 'every-rack' && round && <EveryRackSheet tbl={tbl} round={round} me={me} />}
      {sheet.value === 'leave' && <LeaveSheet code={tbl.room.code} />}
    </main>
  );
}

function Lobby({ tbl, me }: { tbl: TableView; me: string }) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}#/join/${tbl.room.code}`;
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: tbl.room.name, url: link }); return; } catch { /* closed */ }
    }
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const organizer = tbl.room.organizer === me;
  const free = Math.max(0, tbl.room.max_players - tbl.seats.length);
  return (
    <>
      <p class="muted">{t('lobbyLead')}</p>
      <div class="code-box">
        <span class="small">{t('roomCode')}</span>
        <span class="code">{prettyCode(tbl.room.code)}</span>
      </div>
      <button type="button" class="btn" onClick={share}><Icon name="share" />{copied ? t('copied') : t('shareLink')}</button>
      <SeatList tbl={tbl} me={me} free={free} />
      <span class="spacer" />
      {organizer
        ? <button type="button" class="btn primary" disabled={busy.value || tbl.seats.length < 2} onClick={() => act(() => api.deal(tbl.room.code))}>{t('deal')}</button>
        : <p class="note" style={{ textAlign: 'center' }}>{t('waitingForHost', { name: nameOf(tbl, tbl.room.organizer, me) })}</p>}
      {organizer && tbl.seats.length < 2 && <p class="note" style={{ textAlign: 'center' }}>{t('needTwo')}</p>}
      <button type="button" class="btn ghost" onClick={() => openSheet('leave')}><Icon name="exit" />{t('leaveRoom')}</button>
    </>
  );
}

function SeatList({ tbl, me, free }: { tbl: TableView; me: string; free: number }) {
  return (
    <div class="list">
      <h2>{t('players')}</h2>
      {tbl.seats.map((s) => (
        <div class="seat" key={s.uid}>
          <Avatar name={s.name} emoji={s.emoji} />
          <span class="who">{s.uid === me ? `${s.name} (${t('you')})` : s.name}</span>
          {s.uid === tbl.room.organizer && <span class="tag">{t('host')}</span>}
        </div>
      ))}
      {Array.from({ length: free }, (_, i) => <div class="seat free" key={`free-${i}`}><span class="avatar" aria-hidden="true">+</span>{t('freeSeat')}</div>)}
    </div>
  );
}

function Table({ tbl, round, me }: { tbl: TableView; round: RoundView; me: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [just, setJust] = useState<number | null>(null);
  const my = hand.value;
  const myTurn = round.turn === me;
  const drawn = myTurn ? my?.drawn ?? null : null;
  const canTake = myTurn && drawn === null && round.discard_top !== null;
  const canDraw = myTurn && !round.has_drawn && (round.deck_count > 0 || (round.discards?.length ?? 2) > 1);
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  useEffect(() => setSelected(null), [round.move_no]);
  useEffect(() => { if (just === null) return; const id = setTimeout(() => setJust(null), 2500); return () => clearTimeout(id); }, [just]);

  const code = tbl.room.code;
  const swap = (slot: number) => {
    if (!myTurn || (drawn === null && !canTake)) return;
    if (touch && selected !== slot) { setSelected(slot); return; }
    const source = drawn !== null ? 'drawn' : 'discard';
    void act(() => api.move(code, round.move_no, { type: 'swap', source, slot })).then((ok) => ok && setJust(slot));
  };
  const others = tbl.seats.filter((s) => s.uid !== me);
  const turnName = nameOf(tbl, round.turn, me);
  return (
    <>
      <div class="opponents">
        {others.map((s: Seat) => (
          <div key={s.uid} class={'opp' + (round.turn === s.uid ? ' turn' : '')}>
            <Avatar name={s.name} emoji={s.emoji} />
            <span>{s.name}</span>
            <span class="total">{s.total}</span>
          </div>
        ))}
      </div>
      <div class="piles">
        <button type="button" class={'pile' + (canDraw ? ' can' : '')} disabled={!canDraw || busy.value}
          aria-label={`${t('draw')}, ${t('deckLeft', { n: round.deck_count })}`}
          onClick={() => act(() => api.move(code, round.move_no, { type: 'draw' }))}>
          <span class={'card back' + (round.deck_count === 0 ? ' empty' : '')}><Icon name="deck" /></span>
          {canDraw ? t('draw') : t('deckLeft', { n: round.deck_count })}
        </button>
        <div class="pile">
          {round.discard_top !== null
            ? <span class="card face" role="img" aria-label={`${t('discard')} ${round.discard_top}`}>{round.discard_top}</span>
            : <span class="card empty" />}
          {t('discard')}
        </div>
        {drawn !== null ? (
          <div class="panel drawn">
            <span class="card drawn" role="img" aria-label={`${t('draw')} ${drawn}`}>{drawn}</span>
            <span class="text">
              <span>{selected !== null ? t('hintConfirm') : t('hintDrawn')}</span>
              <button type="button" class="btn" disabled={busy.value} onClick={() => act(() => api.move(code, round.move_no, { type: 'discard' }))}>{t('discardIt')}</button>
            </span>
          </div>
        ) : myTurn ? (
          <div class="panel turn" role="status">
            <span class="text">
              <strong>{t('yourTurn')}</strong>
              <span>{selected !== null ? t('hintConfirm') : round.discard_top !== null ? t('hintStart', { n: round.discard_top }) : t('hintStartEmpty')}</span>
            </span>
          </div>
        ) : (
          <div class="panel" role="status">
            <span class="text">
              <strong>{t('turnOf', { name: turnName })}</strong>
              <span>{round.has_drawn ? t('theyDrew', { name: turnName }) + (round.drawn ? ` (${round.drawn})` : '') : t('rackLocked')}</span>
            </span>
          </div>
        )}
      </div>
      {my && <Rack cards={my.cards} deckSize={round.deck_size} just={just} selected={selected}
        onSlot={myTurn && (drawn !== null || canTake) && !busy.value ? swap : undefined} />}
    </>
  );
}

function RoundOver({ tbl, round, me }: { tbl: TableView; round: RoundView; me: string }) {
  const organizer = tbl.room.organizer === me;
  const matchWinner = tbl.match?.winner ?? null;
  const myRack = round.players[me]?.rack ?? hand.value?.cards ?? null;
  const winner = round.winner;
  const title = winner === null ? t('roundStopped', { n: round.number }) : winner === me ? t('youWinRound', { n: round.number }) : t('winsRound', { name: nameOf(tbl, winner, me), n: round.number });
  if (matchWinner) {
    const ranked = [...tbl.seats].sort((a, b) => b.total - a.total);
    return (
      <>
        <div class="result">
          <Icon name="trophy" />
          <span class="muted">{t('matchOver')}</span>
          <h1>{matchWinner === me ? t('youWinMatch') : t('winsMatch', { name: nameOf(tbl, matchWinner, me) })}</h1>
        </div>
        <ol class="list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {ranked.map((s, i) => (
            <li key={s.uid} class={'place' + (s.uid === matchWinner ? ' first' : '')}>
              <span class="n">{i + 1}</span><span class="who">{s.uid === me ? t('you') : s.name}</span><span class="pts">{s.total}</span>
            </li>
          ))}
        </ol>
        <button type="button" class="btn ghost" onClick={() => openSheet('every-rack')}>{t('everyRack')}</button>
        <span class="spacer" />
        {organizer
          ? <button type="button" class="btn primary" disabled={busy.value || tbl.seats.length < 2} onClick={() => act(() => api.deal(tbl.room.code))}>{t('newMatch')}</button>
          : <p class="note" style={{ textAlign: 'center' }}>{t('waitingNewMatch')}</p>}
        <button type="button" class="btn ghost" onClick={() => go('#/')}>{t('backToRooms')}</button>
      </>
    );
  }
  return (
    <>
      <div class="result">
        {winner !== null && <Icon name="trophy" />}
        {winner !== null && <h1>{t('rackComplete')}</h1>}
        <span class={winner === null ? '' : 'muted'}>{winner === null ? <h1>{title}</h1> : title}</span>
      </div>
      {myRack && <Rack cards={myRack} deckSize={round.deck_size} small signs={false} />}
      <table class="scores-table">
        <thead><tr><th scope="col">{t('players')}</th><th scope="col">{t('thisRound')}</th><th scope="col">{t('scores')}</th></tr></thead>
        <tbody>
          {tbl.seats.map((s) => (
            <tr key={s.uid}>
              <th scope="row" class={s.uid === winner ? 'win' : ''}>{s.uid === me ? t('you') : s.name}</th>
              <td class={'num' + (s.uid === winner ? ' win' : '')}>{round.players[s.uid]?.score ?? '–'}</td>
              <td class="num">{s.total} / {tbl.room.target_score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" class="btn ghost" onClick={() => openSheet('every-rack')}>{t('everyRack')}</button>
      <span class="spacer" />
      {organizer
        ? <button type="button" class="btn primary" disabled={busy.value} onClick={() => act(() => api.deal(tbl.room.code))}>{t('dealNext')}</button>
        : <p class="note" style={{ textAlign: 'center' }}>{t('waitingForHost', { name: nameOf(tbl, tbl.room.organizer, me) })}</p>}
    </>
  );
}

function EveryRackSheet({ tbl, round, me }: { tbl: TableView; round: RoundView; me: string }) {
  return (
    <Sheet title={t('everyRack')}>
      <div class="racks">
        {Object.entries(round.players).map(([uid, p]) => p.rack && (
          <section key={uid} class={uid === round.winner ? 'winner' : ''}>
            <header>
              <strong>{nameOf(tbl, uid, me)}</strong>
              <span class="num" style={{ fontSize: '20px', fontWeight: 700 }}>{p.score ?? 0}</span>
              <span class="small">{runLength(p.rack) === 10 ? t('complete') : t('inOrder', { n: runLength(p.rack) })}</span>
            </header>
            <Rack cards={p.rack} deckSize={round.deck_size} small signs={false} />
          </section>
        ))}
      </div>
    </Sheet>
  );
}

function ScoresSheet({ tbl, me }: { tbl: TableView; me: string }) {
  const match = history.value?.matches.at(-1);
  const best = Math.max(0, ...tbl.seats.map((s) => s.total));
  return (
    <Sheet title={t('scores')}>
      <div class="list">
        {tbl.seats.map((s) => (
          <div key={s.uid} class="field" style={{ gap: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: s.uid === me ? 600 : 400 }}>{s.uid === me ? t('you') : s.name}</span>
              <span class="num" style={{ fontWeight: 700 }}>{s.total} <span class="small">/ {tbl.room.target_score}</span></span>
            </div>
            <div class="bar-track" role="img" aria-label={`${s.total} / ${tbl.room.target_score}`}>
              <div style={{ width: `${Math.min(100, (100 * s.total) / tbl.room.target_score)}%`, opacity: s.total === best ? 1 : 0.55 }} />
            </div>
          </div>
        ))}
      </div>
      {match && match.rounds.length > 0 && (
        <>
          <table class="scores-table">
            <thead><tr><th scope="col">{t('round')}</th>{tbl.seats.map((s) => <th scope="col" key={s.uid}>{s.uid === me ? t('you') : s.name}</th>)}</tr></thead>
            <tbody>
              {match.rounds.map((r) => (
                <tr key={r.number}>
                  <th scope="row">{r.number}</th>
                  {tbl.seats.map((s) => <td key={s.uid} class={'num' + (r.winner === s.uid ? ' win' : '')}>{r.scores[s.uid] ?? '–'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p class="small">{t('roundWinnerBold')}</p>
        </>
      )}
    </Sheet>
  );
}

function LeaveSheet({ code }: { code: string }) {
  const [error, setError] = useState<string | null>(null);
  const leave = async () => {
    try { await api.leave(code); closeSheet(); setTimeout(() => replace('#/'), 0); }
    catch (e) { setError((e as { reason?: string }).reason ?? 'generic'); }
  };
  return (
    <Sheet title={t('leaveRoom')}>
      <ErrorBox reason={error} />
      <button type="button" class="btn danger" onClick={leave}>{t('leaveRoom')}</button>
      <button type="button" class="btn ghost" onClick={closeSheet}>{t('cancel')}</button>
    </Sheet>
  );
}