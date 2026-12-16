import { along, chains, fit, runLength, valuesOf } from '../core/rack';
import { isJoker } from '../core/rules';
import { t } from '../core/messages';
import { Icon, Star } from './common';

interface Props {
  cards: number[];
  deckSize: number;
  small?: boolean;
  /** Slot index of the card just placed (cyan). */
  just?: number | null;
  /** When set, the rows are buttons. */
  onSlot?: (slot: number) => void;
  selected?: number | null;
  signs?: boolean;
  /** Slot whose number is hidden while a card flies to or from it. */
  hidden?: number | null;
  /** Powerful mode: Jokers count as Powerful scoring wants them. */
  powerful?: boolean;
  /** Powerful mode, a rack that did not win: its chains scored half (a dimmer gold edge). */
  half?: boolean;
}

/** The rack, lowest at the bottom: points on the left, the number along its row, one sign on the right. */
export function Rack({ cards, deckSize, small, just = null, onSlot, selected = null, signs = true, hidden = null, powerful = false, half = false }: Props) {
  // A Joker shows as a star with the number it counts as (Powerful mode), and counts as that number everywhere.
  const values = valuesOf(cards, deckSize, powerful);
  const run = runLength(values);
  const ch = chains(values);
  // Two next numbers side by side: the same line, in a plain colour (no bonus, no badge).
  const pairs = chains(values, 2);
  const width = small ? 30 : 46;
  return (
    <ol class={'rack' + (small ? ' small' : '') + (half ? ' half' : '')} aria-label="Rack, lowest at the bottom">
      {values.map((card, i) => {
        const joker = isJoker(cards[i]!);
        const c = ch[i];
        const line = c ?? pairs[i];
        const up = !!line && i < line[1];
        const down = !!line && i > line[0];
        const f = fit(card, i, deckSize);
        const state = c ? t('inChain', { n: c[1] - c[0] + 1 }) : f === 'ok' ? t('fitsHere') : f === 'up' ? t('tooBig') : t('tooSmall');
        // A Joker that fills no gap (outside the ordered part and every chain) shows only its star, placed where its
        // row would want a card, with no sign: the number it counts as would only confuse.
        const free = joker && i >= run && !line;
        const label = free ? t('rackRowJokerFree', { slot: i + 1 }) : joker ? t('rackRowJoker', { slot: i + 1, card, state }) : t('rackRow', { slot: i + 1, card, state });
        const at = free ? along(Math.round((deckSize * (i + 0.5)) / 10), deckSize) : along(card, deckSize);
        const cls = 'tile' + (line ? ' chain' : '') + (line && !c ? ' pair' : '') + (up ? ' join-up' : '') + (down ? ' join-down' : '')
          + (onSlot ? ' can' : '') + (selected === i ? ' selected' : '') + (joker ? ' joker' : '');
        const inner = (
          <>
            <span class="mark" style={{ visibility: hidden === i ? 'hidden' : undefined, left: `calc((100% - ${width}px) * ${at.toFixed(3)})` }}>
              <i />{free ? <b class="joker"><Star class="alone" /></b> : joker ? <b class="joker"><Star />{card}</b> : <b>{card}</b>}<i />
            </span>
            {up && <span class="bridge" aria-hidden="true" />}
          </>
        );
        return (
          <li key={i} data-slot={i} class={'slot' + (i < run ? ' earned' : '') + (just === i ? ' just' : '')}>
            <span class="pts" aria-hidden="true">{5 * (i + 1)}</span>
            {onSlot
              ? <button type="button" class={cls} aria-label={label} aria-pressed={selected === i} onClick={() => onSlot(i)}>{inner}</button>
              : <div class={cls} role="img" aria-label={label}>{inner}</div>}
            {signs && (
              <span class="sign" aria-hidden="true">
                {free ? null : c ? (i === Math.floor((c[0] + c[1]) / 2) ? <span class="chain-n">×{c[1] - c[0] + 1}</span> : null)
                  : <Icon name={f === 'ok' ? 'tick' : f} class={f} />}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}