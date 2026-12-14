// Read-only distribution of first landings. Never roll the dice or inspect a deck.
import { BOARD, MAX_DOUBLES, ownerOf, priceOf, rentFor, roundEvent } from './monopoly-engine.js?v=33.35.0';
export function outlook(state) {
  const player = state.players[state.turn];
  if (!player || state.phase !== 'roll' || player.inJail || player.bankrupt || state.winner != null) return null;
  const result = { sale: 0, rent: 0, other: 0, speeding: 0, rows: [] };
  for (let sum = 2; sum <= 12; sum++) {
    const sq = (player.pos + sum) % BOARD.length, square = BOARD[sq];
    // Every even total has exactly one pair of equal dice.
    const speeding = state.doubles >= MAX_DOUBLES - 1 && sum % 2 === 0 ? 1 : 0;
    const ways = 6 - Math.abs(sum - 7) - speeding;
    let kind = 'other', amount = 0;
    if (square.price) {
      const owner = ownerOf(state, sq);
      if (owner === null) { kind = 'sale'; amount = priceOf(state, sq); }
      else if (owner === state.turn) kind = 'mine';
      else if (state.players[owner]?.bankrupt) kind = 'other';
      else if (state.mortgaged[sq]) kind = 'mortgage';
      else { kind = 'rent'; amount = rentFor(state, sq, sum); }
    } else if (square.type === 'tax' && roundEvent(state)?.id !== 'tax-free') {
      kind = 'tax'; amount = square.amount;
    }
    result[kind === 'rent' || kind === 'sale' ? kind : 'other'] += ways;
    result.speeding += speeding;
    result.rows.push({ sum, sq, ways, kind, amount });
  }
  return result;
}
