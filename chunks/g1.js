// Single-race G1 saddle IDs from uma.moe/resources/current/race_to_saddle_mapping.json.
// Exclude crowns, G2 and G3 even when they appear in win_saddle_id_array.
export const dirtG1 = new Set([29,30,31,32,36,37,38,39,156,157,158,159,160,161,162,163,164,165,166,167,168]);
const turfG1 = new Set([10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,33,34,35,147,148,153,155,184]);

export function g1Wins(ids = []) {
  return [...new Set((ids ?? []).map(Number))].filter(id => turfG1.has(id) || dirtG1.has(id));
}
