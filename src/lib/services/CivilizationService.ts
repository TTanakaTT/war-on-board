import { CIVILIZATION_BONUSES, CIVILIZATION_CONDITIONS } from "#lib/domain/config.ts";
import {
  attackAgainstPiece,
  CIVILIZATION_CONDITION_IDS,
  civilizationLevel,
  pieceConfig,
  resourceCap,
  SIDES,
  wallCap,
  type CivilizationConditionId,
  type Panel,
  type Piece,
  type Player,
} from "#lib/domain/model.ts";
import {
  HomeBaseRepository,
  MatchStatsRepository,
  PanelRepository,
  PiecesRepository,
  TurnRepository,
} from "#lib/store.svelte.ts";

export class CivilizationService {
  static achieved(player: Player): readonly CivilizationConditionId[] {
    return TurnRepository.get().achievedConditions[player] ?? [];
  }

  static level(player: Player): number {
    return civilizationLevel(this.achieved(player));
  }

  /** Current value compared against the condition's threshold. */
  static progress(player: Player, id: CivilizationConditionId): number {
    const owned = () => PanelRepository.getAll().filter((p) => p.player === player);
    switch (id) {
      case "combatUnits":
        return PiecesRepository.getPiecesByPlayer(player)
          .filter((p) => pieceConfig(p.pieceType).isCombatUnit)
          .reduce((sum, p) => sum + p.stackCount, 0);
      case "lostUnits":
        return SIDES.reduce(
          (sum, side) =>
            sum +
            Object.values(MatchStatsRepository.get()[side].lostUnitCounts).reduce(
              (a, b) => a + b,
              0,
            ),
          0,
        );
      case "maxResourcePanels": {
        const cap = resourceCap(this.achieved(player));
        return owned().filter((p) => p.resource >= cap).length;
      }
      case "resources":
        return TurnRepository.get().resources[player] ?? 0;
      case "maxWallPanels": {
        const cap = wallCap(this.achieved(player));
        return owned().filter((p) => p.wall >= cap).length;
      }
      case "totalWall":
        return owned().reduce((sum, p) => sum + p.wall, 0);
    }
  }

  /** Raw attack against pieces, judged by the wall currently under the piece. */
  static attackOf(piece: Piece): number {
    const wall = PanelRepository.find(piece.panelPosition)?.wall ?? 0;
    return attackAgainstPiece(piece, this.achieved(piece.player), wall);
  }

  /** <panel> owned by <player>; a change of owner lowers resource and wall to the new caps. */
  static withOwner(panel: Panel, player: Player): Panel {
    if (panel.player === player) return panel;
    const achieved = this.achieved(player);
    return {
      ...panel,
      player,
      resource: Math.min(panel.resource, resourceCap(achieved)),
      wall: Math.min(panel.wall, wallCap(achieved)),
    };
  }

  /** Achieves every condition both sides now meet, in condition order. */
  static checkAchievements(): void {
    for (const side of SIDES) {
      for (const id of CIVILIZATION_CONDITION_IDS) {
        if (this.achieved(side).includes(id)) continue;
        if (this.progress(side, id) >= CIVILIZATION_CONDITIONS[id].threshold) {
          this.achieve(side, id);
        }
      }
    }
  }

  private static achieve(player: Player, id: CivilizationConditionId): void {
    const turn = TurnRepository.get();
    TurnRepository.set({
      ...turn,
      achievedConditions: {
        ...turn.achievedConditions,
        [player]: [...this.achieved(player), id],
      },
    });

    const homePosition = HomeBaseRepository.getByPlayer(player)?.panelPosition;
    const home = homePosition && PanelRepository.find(homePosition);
    if (!home || home.player !== player) return;
    if (id === "maxResourcePanels") {
      const increase = CIVILIZATION_BONUSES.maxResourcePanels.resourceCapIncrease;
      PanelRepository.update({ ...home, resource: home.resource + increase });
    } else if (id === "totalWall") {
      const increase = CIVILIZATION_BONUSES.totalWall.wallCapIncrease;
      PanelRepository.update({ ...home, wall: home.wall + increase });
      MatchStatsRepository.addBuiltWall(player, increase);
    }
  }
}
