import { type Hand, type Hands, RANKS, SEATS, type Seat, type Strain, SUITS, type Suit, handSize, nextSeat, sideOf } from './model.js';

export interface PlayContract {
  strain: Strain;
  declarer: Seat;
  level?: number;
}

/** A contract being played and the cards played so far, as "SA", "HT"… in order. */
export interface Play {
  contract: PlayContract;
  played: string[];
  /** Who leads to the first trick; declarer's left-hand opponent when not set, any seat in an ending. */
  leader?: Seat;
  /** Declarer plays alone, without the trick numbers, against defenders who always play a best card. */
  auto?: boolean;
  /** In auto play, the defenders' hands stay hidden until the hand is played out. */
  hideDefenders?: boolean;
  /** Any card held may be played, also one that does not follow suit, as a tournament director needs. */
  revokes?: boolean;
}

export interface Trick {
  cards: string[];
  leader: Seat;
  winner: Seat;
}

export interface Position {
  /** Cards still held. */
  hands: Hands;
  /** Cards held when the current trick began, which is what the solver wants. */
  startHands: Hands;
  trick: string[];
  leader: Seat;
  /** Who plays next, null once every card is played. */
  next: Seat | null;
  won: { NS: number; EW: number };
  lastTrick: Trick | null;
  /** Every finished trick in order. */
  tricks: Trick[];
  /** Cards the player next may play by the rules. */
  legal: Set<string>;
  /** Cards the player next may click: the legal ones, or every card held when revokes are allowed. */
  playable: Set<string>;
  /** Cards played so far that did not follow suit though they could have. */
  revoked: Set<string>;
}

const higher = (a: string, b: string) => RANKS.indexOf(a) < RANKS.indexOf(b);

export function trickWinner(cards: string[], leader: Seat, strain: Strain): Seat {
  let best = 0;
  cards.forEach((card, i) => {
    const top = cards[best]!;
    const beats = card[0] === top[0] ? higher(card[1]!, top[1]!) : card[0] === strain;
    if (beats) best = i;
  });
  let seat = leader;
  for (let i = 0; i < best; i++) seat = nextSeat(seat);
  return seat;
}

function copyHands(hands: Hands): Hands {
  return Object.fromEntries(SEATS.map((s) => [s, { ...hands[s] }])) as Hands;
}

function legalCards(hand: Hand, trick: string[]): Set<string> {
  const led = trick[0]?.[0] as Suit | undefined;
  const suits = led && hand[led] ? [led] : SUITS;
  return new Set(suits.flatMap((s) => [...hand[s]].map((r) => s + r)));
}

/** Replays the cards, dropping any from the first one that could not have been played. */
export function position(start: Hands, play: Play): Position {
  const hands = copyHands(start);
  let startHands = copyHands(hands);
  let leader = play.leader ?? nextSeat(play.contract.declarer);
  let trick: string[] = [];
  let lastTrick: Trick | null = null;
  const tricks: Trick[] = [];
  const won = { NS: 0, EW: 0 };
  const total = handSize(hands.N);
  const revoked = new Set<string>();
  let count = 0;

  for (const card of play.played) {
    if (count >= 4 * total) break;
    let seat = leader;
    for (let i = 0; i < trick.length; i++) seat = nextSeat(seat);
    const legal = legalCards(hands[seat], trick);
    if (!legal.has(card)) {
      if (!play.revokes || !hands[seat][card[0] as Suit].includes(card[1]!)) break;
      revoked.add(card);
    }
    hands[seat][card[0] as Suit] = hands[seat][card[0] as Suit].replace(card[1]!, '');
    trick.push(card);
    count++;
    if (trick.length === 4) {
      const winner = trickWinner(trick, leader, play.contract.strain);
      won[sideOf(winner)]++;
      lastTrick = { cards: trick, leader, winner };
      tricks.push(lastTrick);
      leader = winner;
      trick = [];
      startHands = copyHands(hands);
    }
  }
  play.played.length = count;

  let next: Seat | null = leader;
  for (let i = 0; i < trick.length; i++) next = nextSeat(next);
  if (count >= 4 * total) next = null;
  const legal = next ? legalCards(hands[next], trick) : new Set<string>();
  const playable = next && play.revokes ? legalCards(hands[next], []) : legal;
  return { hands, startHands, trick, leader, next, won, lastTrick, tricks, legal, playable, revoked };
}

/** Who sits where in the current or last trick, for drawing it. */
export function trickSeats(cards: string[], leader: Seat): Partial<Record<Seat, string>> {
  const out: Partial<Record<Seat, string>> = {};
  let seat = leader;
  for (const card of cards) {
    out[seat] = card;
    seat = nextSeat(seat);
  }
  return out;
}

/** "4HS", "NE": level (if any), strain with N for notrump, declarer. */
export function contractCode(c: PlayContract): string {
  return `${c.level ?? ''}${c.strain === 'NT' ? 'N' : c.strain}${c.declarer}`;
}

export function parseContractCode(code: string): PlayContract | null {
  const m = code.match(/^([1-7]?)([SHDCN])([NESW])$/);
  if (!m) return null;
  return { level: m[1] ? Number(m[1]) : undefined, strain: m[2] === 'N' ? 'NT' : (m[2] as Suit), declarer: m[3] as Seat };
}

/** The par contract in the PBN Minimax form, e.g. "4SN420" or "5HDE-500". */
export function contractFromMinimax(minimax: string | undefined | null): PlayContract | null {
  const m = minimax?.match(/^([1-7])([SHDCN])D?R?([NESW])/);
  if (!m) return null;
  return { level: Number(m[1]), strain: m[2] === 'N' ? 'NT' : (m[2] as Suit), declarer: m[3] as Seat };
}

/** Takes back the last card; in auto play also the defenders' replies, back to declarer's side. */
export function undo(start: Hands, play: Play): void {
  const declarers = sideOf(play.contract.declarer);
  do play.played.pop();
  while (play.auto && play.played.length && sideOf(position(start, play).next ?? play.contract.declarer) !== declarers);
}

/** A defender's best card, the lowest of equal ones. */
export function bestCard(legal: Iterable<string>, values: Map<string, number>): string | undefined {
  const cards = [...legal];
  const top = Math.max(...cards.map((c) => values.get(c) ?? 0));
  return cards.filter((c) => values.get(c) === top).sort((a, b) => RANKS.indexOf(b[1]!) - RANKS.indexOf(a[1]!))[0];
}
