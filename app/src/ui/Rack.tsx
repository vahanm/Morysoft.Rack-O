import { along, chains, fit, runLength } from '../core/rack';
import { t } from '../core/messages';
import { Icon } from './common';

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
}

/** The rack, lowest at the bottom: points on the left, the number along its row, one sign on the right. */
export function Rack({ cards, deckSize, small, just = null, onSlot, selected = null, signs = true, hidden = null }: Props) {
  const run = runLength(cards);
  const ch = chains(cards);
  // Two next numbers side by side: the same line, in a plain colour (no bonus, no badge).
  const pairs = chains(cards, 2);
  const width = small ? 30 : 46;
  return (
    <ol class={'rack' + (small ? ' small' : '')} aria-label="Rack, lowest at the bottom">
      {cards.map((card, i) => {
        const c = ch[i];
        const line = c ?? pairs[i];
        const up = !!line && i < line[1];
        const down = !!line && i > line[0];
        const f = fit(card, i, deckSize);
        const state = c ? t('inChain', { n: c[1] - c[0] + 1 }) : f === 'ok' ? t('fitsHere') : f === 'up' ? t('tooBig') : t('tooSmall');
        const label = t('rackRow', { slot: i + 1, card, state });
        const cls = 'tile' + (line ? ' chain' : '') + (line && !c ? ' pair' : '') + (up ? ' join-up' : '') + (down ? ' join-down' : '')
          + (onSlot ? ' can' : '') + (selected === i ? ' selected' : '');
        const inner = (
          <>
            <span class="mark" style={{ visibility: hidden === i ? 'hidden' : undefined, left: `calc((100% - ${width}px) * ${along(card, deckSize).toFixed(3)})` }}>
              <i /><b>{card}</b><i />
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
                {c ? (i === Math.floor((c[0] + c[1]) / 2) ? <span class="chain-n">×{c[1] - c[0] + 1}</span> : null)
                  : <Icon name={f === 'ok' ? 'tick' : f} class={f} />}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}