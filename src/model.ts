export type Seat = 'N' | 'E' | 'S' | 'W';
export type Suit = 'S' | 'H' | 'D' | 'C';
export type Strain = Suit | 'NT';
export type Vul = 'None' | 'NS' | 'EW' | 'All';
/** Ranks held in each suit, highest first, ten as "T": { S: "AKQ2", H: "K73", D: "T98", C: "654" }. */
export type Hand = Record<Suit, string>;
export type Hands = Record<Seat, Hand>;

export const SEATS: Seat[] = ['N', 'E', 'S', 'W'];
export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const STRAINS: Strain[] = ['NT', 'S', 'H', 'D', 'C'];
export const RANKS = 'AKQJT98765432';
export const SUIT_GLYPH: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

/** Double dummy tricks for each declarer and strain, as bridge-dds-wasm returns them. */
export type DdTable = Record<Seat, Record<Strain, number>>;

export interface PlayDeal {
  hands: Hands;
  dealer: Seat;
  vul: Vul;
  board?: number | null;
}

export const handSize = (hand: Hand) => SUITS.reduce((n, s) => n + hand[s].length, 0);
export const nextSeat = (seat: Seat): Seat => SEATS[(SEATS.indexOf(seat) + 1) % 4]!;
export const partner = (seat: Seat): Seat => nextSeat(nextSeat(seat));
export const sideOf = (seat: Seat): 'NS' | 'EW' => (seat === 'N' || seat === 'S' ? 'NS' : 'EW');

export function isVulnerable(seat: Seat, vul: Vul): boolean {
  return vul === 'All' || vul === sideOf(seat);
}

/** Hands from the PBN form "N:AKQ2.K73.T98.654 …", starting with the seat named. */
export function handsFromPbn(pbn: string): Hands {
  const [first, rest = ''] = pbn.trim().split(':') as [string, string?];
  const start = SEATS.indexOf(first.toUpperCase() as Seat);
  const hands = {} as Hands;
  rest.trim().split(/\s+/).forEach((text, i) => {
    const [s = '', h = '', d = '', c = ''] = text === '-' ? [] : text.split('.');
    hands[SEATS[(Math.max(0, start) + i) % 4]!] = { S: s, H: h, D: d, C: c };
  });
  for (const seat of SEATS) hands[seat] ??= { S: '', H: '', D: '', C: '' };
  return hands;
}

export function toPbn(hands: Hands): string {
  return 'N:' + SEATS.map((seat) => SUITS.map((s) => hands[seat][s]).join('.')).join(' ');
}
