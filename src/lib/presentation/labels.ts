import { CIVILIZATION_BONUSES, CIVILIZATION_CONDITIONS } from "#lib/domain/config.ts";
import {
  AiStrength,
  type CivilizationConditionId,
  Player,
  type GameMapId,
  type PieceType,
  type PieceTypeCount,
  type Side,
  type Terrain,
} from "#lib/domain/model.ts";
import type { MatchControl, PlayerController } from "#lib/domain/types.ts";
import { m } from "#lib/paraglide/messages.js";

const PIECE_LABELS: Record<PieceType, () => string> = {
  infantry: m.piece_infantry,
  rook: m.piece_rook,
  noble: m.piece_noble,
  archer: m.piece_archer,
  cavalry: m.piece_cavalry,
  heavy: m.piece_heavy,
  siege: m.piece_siege,
};

const AI_LABELS: Record<AiStrength, { level: () => string; option: () => string }> = {
  [AiStrength.STRENGTH_1]: { level: m.ai_strength_level_1, option: m.player_option_ai_strength_1 },
  [AiStrength.STRENGTH_2]: { level: m.ai_strength_level_2, option: m.player_option_ai_strength_2 },
  [AiStrength.STRENGTH_3]: { level: m.ai_strength_level_3, option: m.player_option_ai_strength_3 },
};

const MAP_LABELS: Record<GameMapId, () => string> = {
  plains: m.map_plains,
  narrows: m.map_narrows,
};

/** Plain has no label: it is the default terrain and not in the legend. */
const TERRAIN_LABELS: Record<
  Exclude<Terrain, "plain">,
  { name: () => string; description: () => string }
> = {
  hill: { name: m.terrain_hill, description: m.terrain_hill_description },
  forest: { name: m.terrain_forest, description: m.terrain_forest_description },
  mountain: { name: m.terrain_mountain, description: m.terrain_mountain_description },
};

export const pieceTypeLabel = (pieceType: PieceType) => PIECE_LABELS[pieceType]();

export const mapLabel = (map: GameMapId) => MAP_LABELS[map]();

/** Terrains shown in the legend, in legend order. */
export const legendTerrains = (Object.keys(TERRAIN_LABELS) as (keyof typeof TERRAIN_LABELS)[]).map(
  (terrain) => ({
    terrain,
    name: TERRAIN_LABELS[terrain].name,
    description: TERRAIN_LABELS[terrain].description,
  }),
);

export const seatLabel = (player: Player) =>
  player === Player.SELF ? m.first_player_label() : m.second_player_label();

export const playerInfoOrder = (isWideLayout: boolean): [Side, Side] =>
  isWideLayout ? [Player.SELF, Player.OPPONENT] : [Player.OPPONENT, Player.SELF];

/** Controller name, numbered by seat when both sides would otherwise read the same. */
export function playerDisplayName(
  player: Player,
  controllers: Record<Side, PlayerController>,
  aiStrengths: MatchControl["aiStrengths"],
): string {
  const side: Side = player === Player.SELF ? "self" : "opponent";
  const base = (s: Side) =>
    controllers[s] === "human" ? m.player_option_human() : AI_LABELS[aiStrengths[s]].option();
  if (base("self") !== base("opponent")) return base(side);

  const index = side === "self" ? "1" : "2";
  return controllers[side] === "human"
    ? m.player_option_human_numbered({ index })
    : m.player_option_ai_strength_numbered({ index, level: AI_LABELS[aiStrengths[side]].level() });
}

/** Non-zero counts only; the first entry (0) when all are zero. */
export function visiblePieceTypeCounts(counts: readonly PieceTypeCount[]): PieceTypeCount[] {
  const nonZero = counts.filter((c) => c.count > 0);
  return nonZero.length > 0 ? nonZero : counts.slice(0, 1);
}

const ROMAN_NUMERALS: [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Condensed serif keeps Roman numerals narrow next to the badges' Arabic numerals. */
export const NUMERAL_CLASS = "font-numeral font-stretch-extra-condensed tracking-tighter";

/** Levels are shown in Roman numerals so they never read as resource counts. */
export function romanNumeral(value: number): string {
  let rest = value;
  let result = "";
  for (const [amount, symbol] of ROMAN_NUMERALS) {
    while (rest >= amount) {
      result += symbol;
      rest -= amount;
    }
  }
  return result;
}

const percent = (rate: number) => Math.round(rate * 100);

/** Texts may hold [resource] / [wall] tokens, shown as icons (IconText). */
const CIVILIZATION_CONDITION_LABELS: Record<
  CivilizationConditionId,
  { condition: () => string; bonus: () => string }
> = {
  combatUnits: {
    condition: () =>
      m.civilization_condition_combat_units({
        threshold: CIVILIZATION_CONDITIONS.combatUnits.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_combat_units({
        amount: CIVILIZATION_BONUSES.combatUnits.infantryCostReduction,
      }),
  },
  lostUnits: {
    condition: () =>
      m.civilization_condition_lost_units({
        threshold: CIVILIZATION_CONDITIONS.lostUnits.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_lost_units({
        percent: percent(CIVILIZATION_BONUSES.lostUnits.combatUnitAttackRate),
      }),
  },
  maxResourcePanels: {
    condition: () =>
      m.civilization_condition_max_resource_panels({
        threshold: CIVILIZATION_CONDITIONS.maxResourcePanels.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_max_resource_panels({
        amount: CIVILIZATION_BONUSES.maxResourcePanels.resourceCapIncrease,
      }),
  },
  resources: {
    condition: () =>
      m.civilization_condition_resources({
        threshold: CIVILIZATION_CONDITIONS.resources.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_resources({
        amount: CIVILIZATION_BONUSES.resources.nobleResourceGainIncrease,
      }),
  },
  maxWallPanels: {
    condition: () =>
      m.civilization_condition_max_wall_panels({
        threshold: CIVILIZATION_CONDITIONS.maxWallPanels.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_max_wall_panels({
        percent: percent(CIVILIZATION_BONUSES.maxWallPanels.rookOnWallAttackRate),
      }),
  },
  totalWall: {
    condition: () =>
      m.civilization_condition_total_wall({
        threshold: CIVILIZATION_CONDITIONS.totalWall.threshold,
      }),
    bonus: () =>
      m.civilization_bonus_total_wall({
        amount: CIVILIZATION_BONUSES.totalWall.rookWallGainIncrease,
        capAmount: CIVILIZATION_BONUSES.totalWall.wallCapIncrease,
      }),
  },
};

export const civilizationConditionLabel = (id: CivilizationConditionId) =>
  CIVILIZATION_CONDITION_LABELS[id].condition();

export const civilizationBonusLabel = (id: CivilizationConditionId) =>
  CIVILIZATION_CONDITION_LABELS[id].bonus();
