import { describe, expect, test } from "vitest";
import { GameApi } from "#lib/api/GameApi.ts";
import { HOME_BASE_INIT_RESOURCE, HOME_BASE_INIT_WALL } from "#lib/domain/config.ts";
import {
  ActionError,
  opponentOf,
  PieceType,
  Player,
  type CivilizationConditionId,
} from "#lib/domain/model.ts";
import { CivilizationService } from "#lib/services/CivilizationService.ts";
import { CombatService } from "#lib/services/CombatService.ts";
import { MovementRulesService } from "#lib/services/MovementRulesService.ts";
import { PieceService } from "#lib/services/PieceService.ts";
import { MatchStatsRepository, TurnRepository } from "#lib/store.svelte.ts";
import {
  add,
  newGame,
  panel,
  piece,
  pos,
  setPanel,
  setResources,
  setTurn,
  SIDES,
} from "../helpers.ts";

function setAchieved(player: Player, ids: CivilizationConditionId[]) {
  const turn = TurnRepository.get();
  setTurn({ achievedConditions: { ...turn.achievedConditions, [player]: ids } });
}

const achieved = (player: Player) => CivilizationService.achieved(player);

describe.each(SIDES)("civilization (%s)", (player) => {
  const enemy = opponentOf(player);
  const home = player === Player.SELF ? pos(-3, 0) : pos(3, 0);
  const start = () => newGame(4, player);

  describe("unlocks", () => {
    test("a type above the level is locked until the level reaches it", () => {
      start();
      setResources(player, 100);
      expect(CivilizationService.level(player)).toBe(1);
      expect(GameApi.canGenerate(player, PieceType.ARCHER)).toBe(false);
      expect(GameApi.generatePiece(player, PieceType.ARCHER)).toEqual({
        ok: false,
        error: ActionError.PIECE_LOCKED,
      });

      setAchieved(player, ["lostUnits"]);
      expect(GameApi.canGenerate(player, PieceType.ARCHER)).toBe(true);
      expect(GameApi.generatePiece(player, PieceType.HEAVY)).toEqual({
        ok: false,
        error: ActionError.PIECE_LOCKED,
      });
      expect(GameApi.generatePiece(player, PieceType.ARCHER).ok).toBe(true);
    });
  });

  describe("conditions", () => {
    test("combat units (stackCount summed) are judged after generatePiece", () => {
      start();
      setResources(player, 16);
      add(1, pos(0, 0), player, { stackCount: 3, hp: 30 });
      add(2, pos(0, 1), player, { pieceType: PieceType.ROOK });
      GameApi.generatePiece(player, PieceType.INFANTRY);
      expect(achieved(player)).toEqual([]);
      GameApi.generatePiece(player, PieceType.INFANTRY);
      expect(achieved(player)).toEqual(["combatUnits"]);
    });

    test("lost units of both sides are summed and both sides achieve at once", () => {
      start();
      MatchStatsRepository.addLostUnits(player, PieceType.INFANTRY, 9);
      GameApi.endTurn(player);
      expect(achieved(player)).toEqual([]);
      MatchStatsRepository.addLostUnits(enemy, PieceType.ARCHER, 1);
      GameApi.endTurn(enemy);
      expect(achieved(player)).toEqual(["lostUnits"]);
      expect(achieved(enemy)).toEqual(["lostUnits"]);
    });

    test("own panels at the resource cap (home base included) raise the home base resource", () => {
      start();
      setPanel(pos(0, 0), { player, resource: 5 });
      setPanel(pos(0, 1), { player, resource: 4 });
      setPanel(pos(1, 0), { player: enemy, resource: 5 });
      GameApi.endTurn(player);
      expect(achieved(player)).toEqual([]);
      setPanel(pos(0, 1), { resource: 5 });
      GameApi.endTurn(enemy);
      expect(achieved(player)).toEqual(["maxResourcePanels"]);
      expect(panel(home).resource).toBe(HOME_BASE_INIT_RESOURCE + 1);
    });

    test("resources are judged after generatePiece", () => {
      start();
      setResources(player, 49 + 8);
      GameApi.generatePiece(player, PieceType.INFANTRY);
      expect(achieved(player)).toEqual([]);
      setResources(player, 50 + 8);
      GameApi.generatePiece(player, PieceType.INFANTRY);
      expect(achieved(player)).toContain("resources");
    });

    test("own panels at the wall cap (home base included) are judged after endTurn", () => {
      start();
      setPanel(pos(0, 0), { player, wall: 5 });
      setPanel(pos(0, 1), { player, wall: 4 });
      setPanel(pos(1, 0), { player: enemy, wall: 5 });
      GameApi.endTurn(player);
      expect(achieved(player)).toEqual([]);
      setPanel(pos(0, 1), { wall: 5 });
      GameApi.endTurn(enemy);
      expect(achieved(player)).toEqual(["maxWallPanels"]);
    });

    test("total wall of own panels raises the home base wall and counts it as built", () => {
      start();
      setPanel(pos(0, 0), { player, wall: 29 });
      setPanel(pos(0, 1), { player: enemy, wall: 30 });
      GameApi.endTurn(player);
      expect(achieved(player)).not.toContain("totalWall");
      setPanel(pos(0, 0), { wall: 30 });
      const built = MatchStatsRepository.get()[player].totalBuiltWall;
      GameApi.endTurn(enemy);
      expect(achieved(player)).toContain("totalWall");
      expect(panel(home).wall).toBe(HOME_BASE_INIT_WALL + 2);
      expect(MatchStatsRepository.get()[player].totalBuiltWall).toBe(built + 2);
    });

    test("an achievement is kept after the condition no longer holds", () => {
      start();
      setResources(player, 50 + 8);
      GameApi.generatePiece(player, PieceType.INFANTRY);
      setResources(player, 0);
      GameApi.endTurn(player);
      GameApi.endTurn(enemy);
      expect(achieved(player)).toContain("resources");
      expect(CivilizationService.level(player)).toBe(1 + achieved(player).length);
    });
  });

  describe("bonuses", () => {
    test("infantry costs 1 less", () => {
      start();
      setAchieved(player, ["combatUnits"]);
      setResources(player, 7);
      expect(GameApi.generatePiece(player, PieceType.INFANTRY).ok).toBe(true);
      expect(TurnRepository.get().resources[player]).toBe(0);
    });

    test("combat units attack pieces at x1.1; rooks do not", () => {
      start();
      setAchieved(player, ["lostUnits"]);
      const infantry = add(1, pos(0, 0), player);
      const rook = add(2, pos(-1, 0), player, { pieceType: PieceType.ROOK });
      CombatService.resolveCombat([infantry], [add(3, pos(0, 1), enemy)]);
      CombatService.resolveCombat([rook], [add(4, pos(-1, 1), enemy)]);
      expect(piece(3).hp).toBeCloseTo(10 - (5 * 1.1 - 1));
      expect(piece(4).hp).toBe(10 - (2 - 1));
      expect(piece(1).hp).toBe(10 - (5 - 1));
    });

    test("a rook on a wall attacks at x2, which also lets it attack stronger defenders", () => {
      start();
      setAchieved(player, ["maxWallPanels"]);
      setPanel(pos(0, 0), { player, wall: 1 });
      const onWall = add(1, pos(0, 0), player, { pieceType: PieceType.ROOK });
      const offWall = add(2, pos(-1, 0), player, { pieceType: PieceType.ROOK });
      const siege = add(3, pos(0, 1), enemy, { pieceType: PieceType.SIEGE });
      expect(MovementRulesService.canDefeatAllDefenders(onWall, [siege])).toBe(true);
      expect(MovementRulesService.canDefeatAllDefenders(offWall, [siege])).toBe(false);
    });

    test("a defending rook is judged by the wall before the attack breaks it", () => {
      newGame(4, enemy);
      setAchieved(player, ["maxWallPanels"]);
      setPanel(pos(0, 1), { player, wall: 0.5 });
      add(1, pos(0, 1), player, { pieceType: PieceType.ROOK });
      add(2, pos(0, 0), enemy);
      expect(GameApi.assignMove(enemy, 2, pos(0, 1)).ok).toBe(true);
      const result = GameApi.endTurn(enemy);
      expect(result.ok && result.value.combatOutcomes[0].wallDamageDealt).toBe(0.5);
      expect(piece(2).hp).toBe(10 - (2 * 2 - 1));
    });

    test("the resource cap is 1 higher", () => {
      start();
      setAchieved(player, ["maxResourcePanels"]);
      setPanel(pos(0, 0), { resource: 5 });
      add(1, pos(0, 0), player, { pieceType: PieceType.NOBLE });
      PieceService.applyPassiveGains(player);
      expect(panel(pos(0, 0)).resource).toBe(6);
    });

    test("nobles raise resource by 2, stopping at the cap", () => {
      start();
      setAchieved(player, ["resources"]);
      setPanel(pos(0, 0), { resource: 2 });
      setPanel(pos(0, 1), { resource: 4 });
      add(1, pos(0, 0), player, { pieceType: PieceType.NOBLE });
      add(2, pos(0, 1), player, { pieceType: PieceType.NOBLE });
      PieceService.applyPassiveGains(player);
      expect(panel(pos(0, 0)).resource).toBe(4);
      expect(panel(pos(0, 1)).resource).toBe(5);
    });

    test("rooks raise wall by 2 up to a cap 2 higher", () => {
      start();
      setAchieved(player, ["totalWall"]);
      setPanel(pos(0, 0), { wall: 4 });
      setPanel(pos(0, 1), { wall: 6 });
      add(1, pos(0, 0), player, { pieceType: PieceType.ROOK });
      add(2, pos(0, 1), player, { pieceType: PieceType.ROOK });
      PieceService.applyPassiveGains(player);
      expect(panel(pos(0, 0)).wall).toBe(6);
      expect(panel(pos(0, 1)).wall).toBe(7);
    });
  });

  test("a panel changing owner is lowered to the new owner's caps", () => {
    start();
    setAchieved(enemy, ["maxResourcePanels", "totalWall"]);
    setPanel(pos(0, 0), { player: enemy, resource: 6, wall: 7 });
    setPanel(pos(0, 1), { player: Player.UNKNOWN, resource: 6, wall: 7 });
    setPanel(pos(1, 0), { player, resource: 6, wall: 7 });
    add(1, pos(0, 0), player);
    add(2, pos(0, 1), player);
    add(3, pos(1, 0), player);
    PieceService.applyPassiveGains(player);
    expect(panel(pos(0, 0))).toMatchObject({ player, resource: 5, wall: 5 });
    expect(panel(pos(0, 1))).toMatchObject({ player, resource: 5, wall: 5 });
    expect(panel(pos(1, 0))).toMatchObject({ resource: 6, wall: 7 });
  });
});
