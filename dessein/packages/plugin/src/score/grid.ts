// Grille de score — miroir de agents/dessein.md, section « Gates and score »
export const WEIGHTS = { hierarchy: 35, states: 25, distinctiveness: 25, restraint: 15 } as const;
export const PASS_THRESHOLD = 75;
export const MIN_AXIS = 2;
export const MIN_HIERARCHY = 3;
export const MIN_STATES = 3;
export const MAX_ROUNDS = 2;

/** Nombre de marqueurs non justifiés → note de l'axe Distinctiveness. */
export function distinctivenessRating(unjustifiedPatterns: number): number {
  if (unjustifiedPatterns <= 0) return 4;
  if (unjustifiedPatterns === 1) return 3;
  if (unjustifiedPatterns === 2) return 2;
  if (unjustifiedPatterns <= 4) return 1;
  return 0;
}
