<script lang="ts">
  import { isPieceUnlocked, pieceConfig, pieceCost, PieceType } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { CivilizationService } from "#lib/services/CivilizationService.ts";
  import { TurnRepository } from "#lib/store.svelte.ts";
  import { GameApi } from "#lib/api/GameApi.ts";
  import { GameApiClient } from "#lib/api/GameApiClient.ts";
  import Icon from "#lib/presentation/components/primitives/Icon.svelte";
  import CivilizationLevelMark from "./CivilizationLevelMark.svelte";
  import { pieceTypeLabel, romanNumeral } from "#lib/presentation/labels.ts";
  import { MatchService } from "#lib/services/MatchService.ts";

  let {
    pieceType,
    compact = false,
    onPreviewChange,
    additionalClass = "",
  }: {
    pieceType: PieceType;
    compact?: boolean;
    onPreviewChange?: (previewCost: number | undefined) => void;
    additionalClass?: string;
  } = $props();

  let turn = $derived(TurnRepository.get());
  let actingPlayer = $derived(turn.player);
  let currentResources = $derived(turn.resources[String(actingPlayer)] ?? 0);
  let achieved = $derived(CivilizationService.achieved(actingPlayer));
  let cost = $derived(pieceCost(pieceType, achieved));
  let isUnlocked = $derived(isPieceUnlocked(pieceType, achieved));
  let requiredLevel = $derived(pieceConfig(pieceType).requiredLevel);
  let canAfford = $derived(currentResources >= cost);
  let label = $derived(
    isUnlocked
      ? pieceTypeLabel(pieceType)
      : m.piece_locked({ piece: pieceTypeLabel(pieceType), level: romanNumeral(requiredLevel) }),
  );
  let canGenerate = $derived(GameApi.canGenerate(actingPlayer, pieceType));
  let isHumanTurn = $derived(MatchService.getControllerForCurrentTurn() === "human");
  let isAutomationRunning = $derived(MatchService.isAutomationRunning());
  let buttonClass = $derived(compact ? "h-11 w-11 rounded-2xl px-0" : "");

  function startPreview(): void {
    if (isUnlocked) onPreviewChange?.(cost);
  }

  function endPreview(): void {
    onPreviewChange?.(undefined);
  }
</script>

<div
  role="presentation"
  onmouseenter={startPreview}
  onmouseleave={endPreview}
  title={compact || !isUnlocked ? label : undefined}
  aria-label={label}
>
  <button
    type="button"
    class="border-primary dark:border-primary-dark text-onbackground dark:text-onbackground-dark shadow-primary dark:shadow-primary-dark hover:ring-primary dark:hover:ring-primary-dark relative mt-0.5 mb-2 flex items-center justify-center gap-2 rounded-3xl border px-5 py-2.5 shadow-md transition-all duration-200 ease-in-out hover:ring active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 {buttonClass} {additionalClass}"
    onclick={() => GameApiClient.generatePiece(actingPlayer, pieceType)}
    disabled={!isUnlocked ||
      !canAfford ||
      !canGenerate ||
      !isHumanTurn ||
      isAutomationRunning ||
      turn.winner !== null}
    aria-label={label}
  >
    <Icon icon={pieceConfig(pieceType).iconName} size={20} />
    {#if !compact}
      <span>{pieceTypeLabel(pieceType)}</span>
    {/if}
    {#if !isUnlocked}
      <span
        class="bg-surface text-onsurface dark:bg-surface-dark dark:text-onsurface-dark absolute -right-1.5 -bottom-1.5 flex items-center rounded-md px-0.5 text-xs leading-none font-bold"
      >
        <Icon icon="lock" size={12} />
        <CivilizationLevelMark level={requiredLevel} iconSize={12} />
      </span>
    {/if}
  </button>
</div>
