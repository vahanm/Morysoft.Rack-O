// Powerful mode (Gameplay canvas, "Powerful mode"): the shop before a round, the powerup bar under the rack, and the
// sheets for From the discards, Take a card and Look. The server checks every use (rules.php); these only ask.
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../core/api';
import { errorText, t, type Key } from '../core/messages';
import { act, busy, cart, hand, notice, play } from '../core/room';
import { closeSheet, openSheet } from '../core/router';
import { POWER_BUDGET, POWERS, ROUND_POWERS, type PowerKey } from '../core/rules';
import type { Powers, RoundView, TableView } from '../core/types';
import { Bolt, Icon, Sheet, type IconName } from './common';
import { CardBack, CardFace } from './Flights';

/** A powerup waiting for rows in my rack: Shift's two rows, or the row a chosen card goes to. */
export type PowerMode =
  | { kind: 'shift'; first: number | null }
  | { kind: 'pile'; index: number; card: number }
  | { kind: 'take'; target: string; slot2: number };
export const powerMode = signal<PowerMode | null>(null);

const ICONS: Record<PowerKey, IconName> = {
  peek: 'eye', second: 'second', shuffle: 'shuffle', redeal: 'redeal', shift: 'shift', pile: 'pile', take: 'take', look: 'look',
};
const GROUPS: [Key, string, PowerKey[]][] = [
  ['shopAllRound', 'round', ['peek', 'second']],
  ['shopBeforeFirst', 'once', ['shuffle', 'redeal']],
  ['shopOnce', 'once', ['shift', 'pile', 'take', 'look']],
];
const empty = (): Powers => ({ peek: 0, second: 0, shuffle: 0, redeal: 0, shift: 0, pile: 0, take: 0, look: 0 });
export const cost = (c: Partial<Powers>) => (Object.keys(POWERS) as PowerKey[]).reduce((n, k) => n + (c[k] ?? 0) * POWERS[k], 0);
export const isPowerful = (tbl: TableView | null) => tbl?.room.mode === 'powerful';
const name = (k: PowerKey) => t(`pw_${k}` as Key);

/** The shop button for the lobby and the round's result: opens the shop, shows the points left. */
export function ShopButton() {
  const left = POWER_BUDGET - cost(cart.value ?? {});
  return (
    <button type="button" class="btn shop-btn" onClick={() => openSheet('shop')}>
      <Icon name="take" />{t('powerups')}<span class="price"><Bolt />{left}</span>
    </button>
  );
}

/** Opens the shop once when a Powerful round's result shows (the deal lock gives everyone time to pick). */
const opened = new Set<string>();
export function useShopOnRoundOver(tbl: TableView, round: RoundView, show: boolean) {
  useEffect(() => {
    const key = `${tbl.room.code}/${tbl.match?.number}/${round.number}`;
    if (!show || opened.has(key)) return;
    opened.add(key);
    openSheet('shop');
  }, [tbl.room.code, tbl.match?.number, round.number, show]);
}

export function ShopSheet({ tbl }: { tbl: TableView }) {
  const picks = cart.value ?? empty();
  const [error, setError] = useState<string | null>(null);
  const left = POWER_BUDGET - cost(picks);
  const noLook = !!tbl.room.settings.show_racks;
  const save = (next: Powers) => {
    const before = cart.value;
    cart.value = next;
    setError(null);
    api.cart(tbl.room.code, next).then((r) => { cart.value = r.cart; }, (e: { reason?: string }) => { cart.value = before; setError(e.reason ?? 'generic'); });
  };
  const change = (k: PowerKey, n: number) => save({ ...picks, [k]: Math.max(0, n) });
  return (
    <Sheet title={t('shopTitle')}>
      <p class="muted" style={{ margin: 0 }}><Bolt />{t('shopLead')}</p>
      <div class="meter" role="img" aria-label={t('pointsLeft', { n: left })}>
        <span class="dots" aria-hidden="true">{Array.from({ length: POWER_BUDGET }, (_, i) => <span key={i} class={i < left ? 'on' : ''} />)}</span>
        <span class="price big"><Bolt />{left}</span><span class="small">{t('left')}</span>
      </div>
      {GROUPS.map(([title, kind, keys]) => (
        <div key={title} class="shop-group">
          <h2 class={kind}>{t(title)}</h2>
          <ul>
            {keys.map((k) => {
              const n = picks[k] ?? 0, price = POWERS[k], can = price <= left && !(k === 'look' && noLook);
              const toggle = ROUND_POWERS.includes(k);
              return (
                <li key={k} class={'power-row' + (n > 0 ? ' on' : '') + (n > 0 || can ? '' : ' dim')}>
                  <span class="icon"><Icon name={ICONS[k]} /></span>
                  <span class="text">
                    <span class="name">{name(k)}<span class="price"><Bolt />{price}</span></span>
                    <span class="what">{k === 'look' && noLook ? t('pw_lookNo') : t(`pw_${k}Text` as Key)}</span>
                  </span>
                  {toggle
                    ? <button type="button" class="tick" aria-pressed={n > 0} disabled={!n && !can} aria-label={name(k)} onClick={() => change(k, n ? 0 : 1)}>
                        <span>{n > 0 && <Icon name="tick" />}</span>
                      </button>
                    : <span class="stepper">
                        <button type="button" disabled={!n} aria-label={t('oneLess', { name: name(k) })} onClick={() => change(k, n - 1)}><span><Icon name="minus" /></span></button>
                        <b aria-live="polite">{n}</b>
                        <button type="button" class="more" disabled={!can} aria-label={t('oneMore', { name: name(k), n: price })} onClick={() => change(k, n + 1)}><span><Icon name="plus" /></span></button>
                      </span>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {error && <p class="note" role="alert" style={{ color: 'var(--coral)' }}>{errorText(error)}</p>}
      <p class="small" style={{ textAlign: 'center', margin: 0 }}>{t('shopKept')}</p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button type="button" class="btn ghost" style={{ flex: 1 }} onClick={() => save(empty())}>{t('clear')}</button>
        <button type="button" class="btn primary" style={{ flex: 2 }} onClick={closeSheet}>{t('ready')}</button>
      </div>
    </Sheet>
  );
}

/** Under the rack in a Powerful round: what I bought for this round, each a button while it can be used now. */
export function PowerBar({ round, code, drawn, myTurn }: { round: RoundView; code: string; drawn: number | null; myTurn: boolean }) {
  const my = hand.value;
  const [armed, setArmed] = useState<PowerKey | null>(null);
  useEffect(() => setArmed(null), [round.move_no]);
  const powers = my?.powers;
  if (!my || !powers) return null;
  const keys = (Object.keys(POWERS) as PowerKey[]).filter((k) => (powers[k] ?? 0) > 0);
  if (!keys.length) return null;
  const free = myTurn && drawn === null && !busy.value;
  const discards = round.discards ?? my.discards ?? [];
  const usable: Record<PowerKey, boolean> = {
    peek: false,
    second: myTurn && drawn !== null && !my.redrawn && round.deck_count > 0 && !busy.value,
    shuffle: free && !my.moved,
    redeal: free && !my.moved && round.deck_count >= 10,
    shift: free,
    pile: free && discards.length > 0,
    take: free,
    look: !busy.value && round.status === 'playing',
  };
  const move = (m: Parameters<typeof play.move>[2]) => act(() => play.move(code, round.move_no, m));
  const use = (k: PowerKey) => {
    if (!usable[k]) return;
    powerMode.value = null;
    if (k === 'second') void move({ type: 'redraw' });
    else if (k === 'shuffle' || k === 'redeal') {
      if (armed !== k) { setArmed(k); return; }
      setArmed(null);
      void move({ type: k });
    } else if (k === 'shift') powerMode.value = { kind: 'shift', first: null };
    else openSheet(k === 'pile' ? 'pile' : k === 'take' ? 'take' : 'look');
  };
  return (
    <div class="power-bar" aria-label={t('powerupsThisRound')}>
      {keys.map((k) => (k === 'peek'
        ? <div key={k} class="power-chip on"><Icon name="eye" /><span><b>{name(k)}</b><small>{t('peekOn')}</small></span></div>
        : <button key={k} type="button" class={'power-chip' + (usable[k] ? ' can' : '') + (armed === k ? ' armed' : '')} disabled={!usable[k]} onClick={() => use(k)}>
            <Icon name={ICONS[k]} />
            <span><b>{armed === k ? t('tapAgain') : name(k)}</b><small>{k === 'second' ? t('secondOn') : `×${powers[k]}`}</small></span>
          </button>))}
    </div>
  );
}

/** From the discards: pick any card in the pile, then the row in my rack it goes to. */
export function PileSheet({ round }: { round: RoundView }) {
  const pile = round.discards ?? hand.value?.discards ?? [];
  const [index, setIndex] = useState<number | null>(null);
  return (
    <Sheet title={t('pw_pile')}>
      <p class="muted" style={{ margin: 0 }}>{t('pileLead')}</p>
      <div class="pile-pick">
        {pile.map((card, i) => (
          <button key={i} type="button" class={'pick' + (index === i ? ' on' : '')} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <CardFace value={card} label={i === 0 ? t('pileTopCard', { n: card }) : String(card)} />
          </button>
        ))}
      </div>
      <PickFooter ready={index !== null} next={t('pileNext')} onGo={() => { powerMode.value = { kind: 'pile', index: index!, card: pile[index!]! }; closeSheet(); }} />
    </Sheet>
  );
}

/** Take a card: another player's rack (face down unless the room shows racks or I just looked), one of its rows,
 *  then the row in my rack that trades with it. */
export function TakeSheet({ tbl, round, me }: { tbl: TableView; round: RoundView; me: string }) {
  const others = tbl.seats.filter((s) => s.uid !== me && round.players[s.uid]);
  const [target, setTarget] = useState(others[0]?.uid ?? '');
  const [slot, setSlot] = useState<number | null>(null);
  const seen = round.players[target]?.rack ?? (looked.value?.round === round.number ? looked.value.racks[target] : undefined);
  return (
    <Sheet title={t('pw_take')}>
      <p class="muted" style={{ margin: 0 }}>{seen ? t('takeLeadSeen') : t('takeLeadBlind')}</p>
      <div class="choices" role="tablist" style={{ gridTemplateColumns: `repeat(${Math.max(1, others.length)}, minmax(0, 1fr))` }}>
        {others.map((s) => (
          <button key={s.uid} type="button" role="tab" class="choice" aria-selected={target === s.uid} aria-checked={target === s.uid}
            onClick={() => { setTarget(s.uid); setSlot(null); }}>{s.name}</button>
        ))}
      </div>
      <ol class="take-rows">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i}>
            <span class="pts">{5 * (i + 1)}</span>
            <button type="button" class={'take-row' + (slot === i ? ' on' : '')} aria-pressed={slot === i}
              aria-label={seen ? t('theirSlot', { slot: i + 1, n: seen[i]! }) : t('theirSlotHidden', { slot: i + 1 })} onClick={() => setSlot(i)}>
              {seen ? <span class="num">{seen[i]! > 100 ? '★' : seen[i]}</span> : <CardBack class="mini" />}
              {slot === i && <span>{t('takingThis')}</span>}
            </button>
          </li>
        ))}
      </ol>
      <PickFooter ready={slot !== null && !!target} next={t('takeNext')} onGo={() => { powerMode.value = { kind: 'take', target, slot2: slot! }; closeSheet(); }} />
    </Sheet>
  );
}

function PickFooter({ ready, next, onGo }: { ready: boolean; next: string; onGo: () => void }) {
  return (
    <>
      <p class="note" style={{ margin: 0 }}>{next}</p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button type="button" class="btn ghost" style={{ flex: 1 }} onClick={closeSheet}>{t('cancel')}</button>
        <button type="button" class="btn primary" style={{ flex: 2 }} disabled={!ready} onClick={onGo}>{t('chooseMyRow')}</button>
      </div>
    </>
  );
}

/** Racks seen with Look, kept only while they show (Take a card can use them in that time). */
const looked = signal<{ round: number; racks: Record<string, number[]> } | null>(null);
const LOOK_SECONDS = 5;

/** Look: asks first (it is used up when the racks show), then shows every other rack for 5 seconds. */
export function LookSheet({ tbl, round }: { tbl: TableView; round: RoundView }) {
  const [racks, setRacks] = useState<Record<string, number[]> | null>(null);
  const [left, setLeft] = useState(LOOK_SECONDS);
  useEffect(() => {
    if (!racks) return;
    const id = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(id);
  }, [racks]);
  useEffect(() => { if (racks && left <= 0) { looked.value = null; closeSheet(); } }, [left, racks]);
  useEffect(() => () => { looked.value = null; }, []);
  const look = async () => {
    try {
      const r = await api.look(tbl.room.code);
      if (hand.value) hand.value = { ...hand.value, powers: r.powers };
      looked.value = { round: round.number, racks: r.racks };
      setRacks(r.racks);
    } catch (e) {
      notice.value = (e as { reason?: string }).reason ?? 'generic';
      closeSheet();
    }
  };
  return (
    <Sheet title={t('pw_look')}>
      {!racks
        ? <>
            <p class="muted" style={{ margin: 0 }}>{t('lookAsk', { n: LOOK_SECONDS })}</p>
            <button type="button" class="btn primary" onClick={() => void look()}><Icon name="look" />{t('lookNow')}</button>
          </>
        : <>
            <p class="muted" style={{ margin: 0 }} aria-live="polite">{t('lookFor', { n: Math.max(0, left) })}</p>
            <div class="racks">
              {Object.entries(racks).map(([uid, cards]) => (
                <section key={uid}>
                  <header><strong>{tbl.seats.find((s) => s.uid === uid)?.name ?? uid}</strong></header>
                  <ol class="look-rack">{[...cards].reverse().map((c, i) => <li key={i} class="num">{c > 100 ? '★' : c}</li>)}</ol>
                </section>
              ))}
            </div>
          </>}
    </Sheet>
  );
}
