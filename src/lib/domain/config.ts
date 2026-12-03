// Game balance. Humans tune these values: do not change them unless asked.

export interface PieceConfig {
  iconName: string;
  cost: number;
  maxHp: number;
  attackPowerAgainstPiece: number;
  attackPowerAgainstWall: number;
  defense: number;
  /** Panels advanced per turn. Below MOVEMENT_HOP_COST, one hop takes several turns. */
  movement: number;
  attackRange: number;
  mergeable: boolean;
  /** Counts toward army power. */
  isCombatUnit: boolean;
  /** Civilization level that unlocks generating this type. */
  requiredLevel: number;
}

// Key order is the display order.
export const PIECE_CONFIGS = {
  infantry: {
    iconName: "chess_pawn",
    cost: 8,
    maxHp: 10,
    attackPowerAgainstPiece: 5,
    attackPowerAgainstWall: 1,
    defense: 1,
    movement: 1,
    attackRange: 1,
    mergeable: true,
    isCombatUnit: true,
    requiredLevel: 1,
  },
  rook: {
    iconName: "chess_rook",
    cost: 10,
    maxHp: 10,
    attackPowerAgainstPiece: 2,
    attackPowerAgainstWall: 2,
    defense: 1,
    movement: 1,
    attackRange: 1,
    mergeable: false,
    isCombatUnit: false,
    requiredLevel: 1,
  },
  noble: {
    iconName: "chess_bishop_2",
    cost: 10,
    maxHp: 5,
    attackPowerAgainstPiece: 0,
    attackPowerAgainstWall: 0,
    defense: 0,
    movement: 1,
    attackRange: 0,
    mergeable: false,
    isCombatUnit: false,
    requiredLevel: 1,
  },
  archer: {
    iconName: "archer",
    cost: 10,
    maxHp: 8,
    attackPowerAgainstPiece: 4,
    attackPowerAgainstWall: 0,
    defense: 0,
    movement: 1,
    attackRange: 2,
    mergeable: true,
    isCombatUnit: true,
    requiredLevel: 2,
  },
  cavalry: {
    iconName: "chess_knight",
    cost: 16,
    maxHp: 12,
    attackPowerAgainstPiece: 8,
    attackPowerAgainstWall: 1,
    defense: 1,
    movement: 2,
    attackRange: 1,
    mergeable: true,
    isCombatUnit: true,
    requiredLevel: 2,
  },
  heavy: {
    iconName: "shield",
    cost: 16,
    maxHp: 20,
    attackPowerAgainstPiece: 6,
    attackPowerAgainstWall: 1,
    defense: 2,
    movement: 0.5,
    attackRange: 1,
    mergeable: true,
    isCombatUnit: true,
    requiredLevel: 3,
  },
  siege: {
    iconName: "siege",
    cost: 30,
    maxHp: 30,
    attackPowerAgainstPiece: 1,
    attackPowerAgainstWall: 5,
    defense: 3,
    movement: 1,
    attackRange: 1,
    mergeable: true,
    isCombatUnit: true,
    requiredLevel: 4,
  },
} as const satisfies Record<string, PieceConfig>;

export const HOME_BASE_INIT_RESOURCE = 5;
export const HOME_BASE_INIT_WALL = 10;
export const PLAYER_INIT_RESOURCE = 5;
export const DEFAULT_AUTOMATION_TURN_LIMIT = 100;
/**
 * Passive growth stops at these caps (raised by civilization bonuses) but never lowers a value
 * already above them. A panel taken by the other side is lowered to its new owner's caps.
 */
export const PASSIVE_RESOURCE_CAP = 5;
export const PASSIVE_WALL_CAP = 5;
export const AI_SUPPORT_PIECE_CAP = 4;
export const RESOURCE_THRESHOLD_FOR_GENERATION = 5;
export const DEFAULT_MAX_PIECES_PER_PANEL = 2;
export const HOME_BASE_EXTRA_MAX_PIECES = 1;
/** Movement points per panel; banked points are capped at max(movement, MOVEMENT_HOP_COST). */
export const MOVEMENT_HOP_COST = 1;

export type CivilizationCategory = "combat" | "economy" | "fortification";

// Key order is the display and evaluation order. Each achieved condition raises the level by 1.
export const CIVILIZATION_CONDITIONS = {
  /** Own combat units on the board (stackCount summed). */
  combatUnits: { category: "combat", threshold: 5 },
  /** Units lost by both sides (stackCount summed). */
  lostUnits: { category: "combat", threshold: 10 },
  /** Own panels (home base included) at the resource cap. */
  maxResourcePanels: { category: "economy", threshold: 3 },
  resources: { category: "economy", threshold: 50 },
  /** Own panels (home base included) at the wall cap. */
  maxWallPanels: { category: "fortification", threshold: 3 },
  /** Wall summed over own panels (home base included). */
  totalWall: { category: "fortification", threshold: 40 },
} as const satisfies Record<string, { category: CivilizationCategory; threshold: number }>;

export const CIVILIZATION_BONUSES = {
  combatUnits: { infantryCostReduction: 1 },
  lostUnits: { combatUnitAttackRate: 0.1 },
  /** The home base gains the increase at once. */
  maxResourcePanels: { resourceCapIncrease: 1 },
  resources: { nobleResourceGainIncrease: 1 },
  maxWallPanels: { rookOnWallAttackRate: 1 },
  /** The home base gains the cap increase at once. */
  totalWall: { rookWallGainIncrease: 1, wallCapIncrease: 2 },
} as const;

export interface TerrainConfig {
  iconName?: string;
  passable: boolean;
  /**
   * Extra movement points for a step into or out of this terrain (the larger of both ends,
   * once); a piece slower than MOVEMENT_HOP_COST pays it in turns.
   */
  extraMovementCost: number;
  /** Ranged attacks can neither be fired from nor aimed at this terrain. */
  blocksRangedAttack: boolean;
}

// Key order is the legend order.
export const TERRAIN_CONFIGS = {
  plain: { passable: true, extraMovementCost: 0, blocksRangedAttack: false },
  hill: {
    iconName: "landscape_2",
    passable: true,
    extraMovementCost: 1,
    blocksRangedAttack: false,
  },
  forest: { iconName: "forest", passable: true, extraMovementCost: 1, blocksRangedAttack: true },
  mountain: {
    iconName: "landscape",
    passable: false,
    extraMovementCost: 0,
    blocksRangedAttack: false,
  },
} as const satisfies Record<string, TerrainConfig>;

export interface GameMapConfig {
  layer: number;
  /** Panels other than plain, given for horizontalLayer >= 0 and mirrored to the other half. */
  terrains: readonly {
    horizontalLayer: number;
    verticalLayer: number;
    terrain: keyof typeof TERRAIN_CONFIGS;
  }[];
}

// Key order is the selection order.
export const GAME_MAP_CONFIGS = {
  plains: {
    layer: 5,
    terrains: [
      { horizontalLayer: 0, verticalLayer: 0, terrain: "mountain" },
      { horizontalLayer: 0, verticalLayer: 1, terrain: "hill" },
      { horizontalLayer: 1, verticalLayer: 0, terrain: "hill" },
      { horizontalLayer: 0, verticalLayer: 4, terrain: "forest" },
      { horizontalLayer: 1, verticalLayer: 3, terrain: "forest" },
    ],
  },
  narrows: {
    layer: 6,
    terrains: [
      { horizontalLayer: 0, verticalLayer: 0, terrain: "mountain" },
      { horizontalLayer: 0, verticalLayer: 5, terrain: "mountain" },
      { horizontalLayer: 1, verticalLayer: 4, terrain: "mountain" },
      { horizontalLayer: 0, verticalLayer: 1, terrain: "hill" },
      { horizontalLayer: 0, verticalLayer: 2, terrain: "hill" },
      { horizontalLayer: 1, verticalLayer: 0, terrain: "hill" },
      { horizontalLayer: 0, verticalLayer: 4, terrain: "forest" },
      { horizontalLayer: 1, verticalLayer: 3, terrain: "forest" },
      { horizontalLayer: 2, verticalLayer: 3, terrain: "forest" },
    ],
  },
} as const satisfies Record<string, GameMapConfig>;

export const DEFAULT_GAME_MAP = "plains" satisfies keyof typeof GAME_MAP_CONFIGS;
