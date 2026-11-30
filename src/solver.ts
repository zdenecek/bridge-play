import { type Hands, type Seat, type Strain, sideOf, toPbn } from './model.js';
import type { Play, Position } from './play.js';

/** The part of a bridge-dds-wasm client the play needs. */
export interface Solver {
  solveBoard(
    pbn: string,
    options: { trump: Strain; leader: Seat; trick: never[]; solutions: 1 | 2 | 3 },
  ): Promise<{ cards: { card: string; tricks: number; equals: string[] }[] }>;
}

const cache = new WeakMap<Solver, Map<string, Map<string, number>>>();

/** Total tricks the side to play ends with after each card it may play now. */
export async function cardValues(solver: Solver, play: Play, pos: Position): Promise<Map<string, number>> {
  const pbn = toPbn(pos.startHands as Hands);
  const key = `${pbn}|${play.contract.strain}|${pos.leader}|${pos.trick.join('')}`;
  let known = cache.get(solver);
  if (!known) cache.set(solver, (known = new Map()));
  let values = known.get(key);
  if (!values) {
    const { cards } = await solver.solveBoard(pbn, {
      trump: play.contract.strain, leader: pos.leader, trick: pos.trick as never[], solutions: 3,
    });
    values = new Map();
    for (const c of cards) for (const card of [c.card, ...c.equals]) values.set(card, c.tricks);
    known.set(key, values);
  }
  const won = pos.won[sideOf(pos.next!)];
  return new Map([...values].map(([card, n]) => [card, n + won]));
}
