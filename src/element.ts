import { type DdTable, type PlayDeal, type Seat, SEATS, STRAINS, type Strain, SUITS, SUIT_GLYPH, type Suit, handSize, isVulnerable, sideOf } from './model.js';
import { type Play, type Position, bestCard, position, trickSeats, undo } from './play.js';
import { type Solver, cardValues } from './solver.js';
import { css } from './style.js';
import { type PlayTexts, cs, en } from './texts.js';

type Child = Node | string | null | false | undefined | Child[];

function h(tag: string, attrs: Record<string, string | number | boolean | null | undefined> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : String(v));
  const add = (c: Child) => (Array.isArray(c) ? c.forEach(add) : c && el.append(c));
  children.forEach(add);
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';
function s(tag: string, attrs: Record<string, string | number>, ...children: (Node | string)[]): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
}

const DD_SEATS: Seat[] = ['N', 'S', 'E', 'W'];
const COMPASS = [
  { seat: 'N', x: 84, y: 42, angle: 0 },
  { seat: 'E', x: 126, y: 84, angle: 90 },
  { seat: 'S', x: 84, y: 126, angle: 180 },
  { seat: 'W', x: 42, y: 84, angle: 270 },
] as const;
const DEALER_DISC = 'M84 2.4 L103.8 22.2 A28 28 0 1 1 64.2 22.2 Z';

const suitSpan = (suit: string) => h('span', { class: `suit suit-${suit.toLowerCase()}` }, SUIT_GLYPH[suit as Suit]);
const cardNodes = (card: string) => [suitSpan(card[0]!), card[1]!];

/**
 * Double dummy play of one deal. Set `deal`, and optionally `play`, `table` and `solver` (a
 * bridge-dds-wasm client, or a promise of one). Fires `play-change` with the play after every
 * card or setting, and `close` from the ✕ button. `lang="en"` switches to English.
 */
export class BridgePlayElement extends HTMLElement {
  #deal: PlayDeal | null = null;
  #play: Play | null = null;
  #table: DdTable | null = null;
  #solver: Promise<Solver> | null = null;
  #texts: PlayTexts | null = null;
  #values: Map<string, number> | null = null;
  #valuesKey = '';
  #failed = false;
  #help = false;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #root: ShadowRoot;
  #view = h('div', { class: 'fit' });

  static observedAttributes = ['lang', 'closable'];

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: 'open' });
    this.#root.append(h('style', {}, css), this.#view);
    this.#root.addEventListener('click', (e) => this.#click(e));
  }

  get deal() { return this.#deal; }
  set deal(deal: PlayDeal | null) {
    this.#deal = deal;
    this.#render();
  }

  get play(): Play | null { return this.#play && structuredClone(this.#play); }
  set play(play: Play | null) {
    this.#play = play && structuredClone(play);
    this.#render();
  }

  get table() { return this.#table; }
  set table(table: DdTable | null) {
    this.#table = table;
    this.#render();
  }

  set solver(solver: Solver | Promise<Solver> | null) {
    this.#solver = solver && Promise.resolve(solver);
    this.#valuesKey = '';
    this.#render();
  }

  /** Texts for another language, or to change some of the built-in ones. */
  set texts(texts: Partial<PlayTexts> | null) {
    this.#texts = texts && { ...this.#base(), ...texts };
    this.#render();
  }

  attributeChangedCallback() { this.#render(); }
  connectedCallback() { this.#render(); }
  disconnectedCallback() { clearTimeout(this.#timer); }

  #base(): PlayTexts {
    return (this.getAttribute('lang') ?? document.documentElement.lang).startsWith('en') ? en : cs;
  }

  get #t(): PlayTexts { return this.#texts ?? this.#base(); }

  #startPlay(): Play {
    if (this.#play) return this.#play;
    const t = this.#table;
    let best: Play['contract'] = { strain: 'NT', declarer: 'S' };
    if (t) {
      let top = -1;
      for (const seat of DD_SEATS) for (const strain of STRAINS) if (t[seat][strain] > top) { top = t[seat][strain]; best = { strain, declarer: seat }; }
    }
    return (this.#play = { contract: best, played: [] });
  }

  #changed() {
    this.dispatchEvent(new CustomEvent('play-change', { detail: this.play }));
    this.#render();
  }

  #click(e: Event) {
    const target = e.target as Element;
    const play = this.#play;
    const deal = this.#deal;
    if (!play || !deal) return;
    const card = target.closest<HTMLElement>('[data-card]')?.dataset.card;
    const pick = target.closest<HTMLElement>('[data-pick]')?.dataset.pick;
    const act = target.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (card) play.played.push(card);
    else if (pick) {
      const [declarer, strain] = pick.split(':') as [Seat, Strain];
      const tricks = this.#table?.[declarer][strain];
      play.contract = { declarer, strain, level: tricks !== undefined && tricks >= 7 ? tricks - 6 : undefined };
      play.played = [];
    } else if (act === 'undo') undo(deal.hands, play);
    else if (act === 'restart') play.played = [];
    else if (act === 'auto') {
      play.auto = !play.auto;
      play.hideDefenders = play.auto;
    } else if (act === 'hide') play.hideDefenders = !play.hideDefenders;
    else if (act === 'help') {
      this.#help = !this.#help;
      return this.#render();
    } else if (act === 'close') return void this.dispatchEvent(new CustomEvent('close'));
    else return;
    this.#changed();
  }

  /** Asks the solver for the value of each card the side to play may play, once per position. */
  #request(play: Play, pos: Position) {
    const key = `${JSON.stringify(this.#deal?.hands)}|${play.contract.strain}${play.contract.declarer}|${play.played.join('')}|${play.auto ? 'auto' : ''}`;
    if (key === this.#valuesKey) return;
    this.#valuesKey = key;
    this.#values = null;
    clearTimeout(this.#timer);
    if (!pos.next) return;
    const defending = play.auto && sideOf(pos.next) !== sideOf(play.contract.declarer);
    // The solver cannot take a trick with a revoke in it; defenders then just follow with their lowest card.
    if (pos.trick.some((c) => pos.revoked.has(c))) {
      if (defending) this.#defend(pos, new Map(), key);
      return;
    }
    if (!this.#solver) return;
    this.#solver
      .then((solver) => cardValues(solver, play, pos))
      .then((values) => {
        if (this.#valuesKey !== key) return;
        this.#values = values;
        this.#failed = false;
        if (defending) this.#defend(pos, values, key);
        this.#render();
      })
      .catch((e) => {
        this.#failed = true;
        console.error('Double dummy play failed', e);
        this.#render();
      });
  }

  /** A defender's best card, after a pause, longer before a new lead so the last trick can be seen. */
  #defend(pos: Position, values: Map<string, number>, key: string) {
    const card = values.size ? bestCard(pos.legal, values) : bestCard(pos.legal, new Map([...pos.legal].map((c) => [c, 0])));
    const wait = !pos.trick.length && pos.lastTrick ? 1600 : 450;
    this.#timer = setTimeout(() => {
      if (this.#valuesKey !== key || !card || !this.#play) return;
      this.#play.played.push(card);
      this.#changed();
    }, wait);
  }

  #render() {
    if (!this.isConnected) return;
    const deal = this.#deal;
    if (!deal) return void this.#view.replaceChildren();
    const play = this.#startPlay();
    const pos = position(deal.hands, play);
    this.#request(play, pos);
    const t = this.#t;
    this.#view.replaceChildren(
      h('div', { class: 'deal', style: this.#fit() },
        this.#bar(play, pos, t),
        this.#help ? h('div', { class: 'help' }, h('ul', {}, t.help.map((line) => h('li', {}, line)))) : null,
        this.#board(deal, play, pos, t)),
    );
  }

  /**
   * Every card has a fixed slot, so long suits make the diagram wide. Its width in em is estimated
   * from the longest suits: the element asks for that width and shrinks the font when it gets less.
   */
  #fit(): string {
    const hands = this.#deal!.hands;
    const width = (seat: Seat) => 2 + 1.15 * Math.max(1, ...SUITS.map((suit) => hands[seat][suit].length));
    const need = Math.max(5.5, width('W')) + Math.max(5.8, width('N'), width('S')) + Math.max(6.5, width('E')) + 1.2;
    this.style.setProperty('--bp-need', need.toFixed(2));
    return `font-size: min(1em, calc(100cqi / ${need.toFixed(2)}))`;
  }

  #bar(play: Play, pos: Position, t: PlayTexts) {
    const c = play.contract;
    let state: string;
    if (pos.next) state = `${t.toPlay}: ${t.seats[pos.next]}`;
    else {
      state = t.done;
      if (c.level && this.#deal && handSize(this.#deal.hands.N) === 13) {
        const diff = pos.won[sideOf(c.declarer)] - c.level - 6;
        state += `: ${diff === 0 ? '=' : diff > 0 ? `+${diff}` : `−${-diff}`}`;
      }
      const dd = this.#table?.[c.declarer][c.strain];
      if (play.auto && dd !== undefined) state += ` · ${t.dd} ${dd}`;
    }
    const round = (act: string, label: string, title: string, disabled = false, pressed?: boolean) =>
      h('button', { type: 'button', class: 'round', 'data-act': act, title, 'aria-label': title, disabled, 'aria-pressed': pressed === undefined ? null : String(pressed) }, label);
    const defenders = sideOf(c.declarer) === 'NS' ? 'EW' : 'NS';
    return h('div', { class: 'bar' },
      h('span', { class: 'info' },
        h('span', { class: 'contract', title: t.pick }, c.level ? String(c.level) : '', c.strain === 'NT' ? t.nt : suitSpan(c.strain), ` ${c.declarer}`),
        h('span', { class: 'tricks' }, `NS ${pos.won.NS} · EW ${pos.won.EW}`),
        h('span', { class: 'state' }, state)),
      h('span', { class: 'acts' },
        h('button', { type: 'button', class: 'pill', 'data-act': 'auto', 'aria-pressed': String(!!play.auto), title: t.autoHelp }, t.auto),
        play.auto ? h('button', { type: 'button', class: 'pill', 'data-act': 'hide', 'aria-pressed': String(!!play.hideDefenders), title: t.hideHelp }, t.hide(defenders)) : null,
        round('undo', '↶', t.undo, !play.played.length),
        round('restart', '⟲', t.restart, !play.played.length),
        round('help', '?', t.helpTitle, false, this.#help),
        this.getAttribute('closable') === 'false' ? null : round('close', '✕', t.stop)),
    );
  }

  #board(deal: PlayDeal, play: Play, pos: Position, t: PlayTexts) {
    const defendersTurn = !!pos.next && sideOf(pos.next) !== sideOf(play.contract.declarer);
    const values = play.auto ? null : this.#values;
    const best = values ? Math.max(...[...pos.legal].map((c) => values.get(c) ?? 0)) : 0;

    const hand = (seat: Seat) => {
      const hidden = !!play.auto && !!play.hideDefenders && !!pos.next && sideOf(seat) !== sideOf(play.contract.declarer);
      const toPlay = pos.next === seat;
      const clickable = toPlay && !(play.auto && defendersTurn);
      const longest = Math.max(1, ...SUITS.map((suit) => deal.hands[seat][suit].length));
      const cards = (suit: Suit) => {
        if (hidden) return null;
        const ranks = pos.hands[seat][suit];
        if (!ranks) return '—';
        return [...ranks].map((rank) => {
          const card = suit + rank;
          if (!clickable) return h('span', { class: 'card' }, rank);
          const legal = pos.legal.has(card);
          const revoke = !legal && pos.playable.has(card);
          const value = legal ? values?.get(card) : undefined;
          const grade = value === undefined ? '' : ` v${Math.min(2, best - value)}`;
          return h('button', { type: 'button', class: `card${grade}${revoke ? ' revoke' : ''}`, 'data-card': card, disabled: !legal && !revoke, title: revoke ? t.revoke : null },
            rank, value === undefined ? null : h('sub', {}, String(value)));
        });
      };
      return h('div', { class: `hand ${seat.toLowerCase()}${toPlay ? ' to-play' : ''}${hidden ? ' hidden' : ''}`, style: `--n:${longest}`, title: t.seats[seat] },
        SUITS.map((suit) => [suitSpan(suit), h('span', { class: 'cards' }, cards(suit))]));
    };

    const shown = pos.trick.length ? { cards: pos.trick, leader: pos.leader, winner: null as Seat | null } : pos.lastTrick;
    const center = shown
      ? (() => {
          const bySeat = trickSeats(shown.cards, shown.leader);
          return h('div', { class: `trick${pos.trick.length ? '' : ' done'}` }, SEATS.map((seat) => {
            const card = bySeat[seat];
            const revoke = !!card && pos.revoked.has(card);
            const cls = `tc tc-${seat.toLowerCase()}${card ? ' has' : ''}${shown.winner === seat ? ' won' : ''}${pos.next === seat ? ' next' : ''}${revoke ? ' revoke' : ''}`;
            return h('span', { class: cls, title: revoke ? t.revoke : null }, card ? cardNodes(card) : seat);
          }));
        })()
      : this.#compass(deal, t);

    const full = SEATS.every((seat) => handSize(deal.hands[seat]) === 13);
    const table = this.#table;
    const dd = h('table', { class: 'dd', title: t.pick, 'aria-label': t.ddTitle },
      h('thead', {}, h('tr', {}, h('th', {}), STRAINS.map((st) => h('th', {}, st === 'NT' ? t.nt : suitSpan(st))))),
      h('tbody', {}, DD_SEATS.map((seat) => h('tr', {},
        h('th', {}, seat),
        STRAINS.map((st) => {
          const n = table?.[seat][st];
          const picked = play.contract.declarer === seat && play.contract.strain === st;
          const cls = [full && n !== undefined && n >= 7 ? 'makes' : '', picked ? 'picked' : ''].join(' ').trim();
          return h('td', { class: cls || null, 'data-pick': `${seat}:${st}` }, n === undefined ? '·' : String(n));
        })))));

    const last = pos.lastTrick;
    const lastCards = last ? trickSeats(last.cards, last.leader) : null;
    const corner = h('div', { class: 'corner' },
      this.#failed ? h('span', { class: 'failed' }, t.failed) : null,
      last && lastCards ? h('figure', { class: 'last', title: t.lastTrickHelp },
        h('figcaption', {}, t.lastTrick),
        h('div', { class: 'last-grid' }, SEATS.map((seat) =>
          h('span', { class: `lt-${seat.toLowerCase()}${last.winner === seat ? ' won' : ''}${lastCards[seat] && pos.revoked.has(lastCards[seat]!) ? ' revoke' : ''}` }, lastCards[seat] ? cardNodes(lastCards[seat]!) : null)))) : null);

    return h('div', { class: 'board' },
      SEATS.map(hand),
      h('div', { class: 'header' },
        deal.board ? h('span', { class: 'num' }, String(deal.board)) : null,
        h('span', { class: 'sub' }, `${t.vuls[deal.vul]} / ${deal.dealer}`)),
      h('div', { class: 'center' }, center),
      dd,
      corner);
  }

  #compass(deal: PlayDeal, t: PlayTexts): SVGElement {
    const svg = s('svg', { class: 'compass', viewBox: '0 0 168 168', role: 'img', 'aria-label': t.compass(deal.dealer, t.vuls[deal.vul]) });
    for (const { seat, x, y, angle } of COMPASS) {
      const fill = isVulnerable(seat, deal.vul) ? 'var(--vul)' : 'var(--nonvul)';
      const disc = seat === deal.dealer
        ? s('path', { d: DEALER_DISC, transform: `rotate(${angle} 84 84)`, fill })
        : s('circle', { cx: x, cy: y, r: 28, fill });
      svg.append(s('g', {}, disc, s('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, seat)));
    }
    return svg;
  }
}

/** Registers the element as <bridge-play>, or under another name. */
export function defineBridgePlay(name = 'bridge-play') {
  if (!customElements.get(name)) customElements.define(name, class extends BridgePlayElement {});
}

declare global {
  interface HTMLElementTagNameMap { 'bridge-play': BridgePlayElement }
}
