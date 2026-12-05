<script lang="ts">
  import { Player, type Side } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { romanNumeral } from "#lib/presentation/labels.ts";
  import { LEVEL_UP_ANIMATION_MS } from "#lib/presentation/layout.ts";
  import { CivilizationService } from "#lib/services/CivilizationService.ts";
  import { CivilizationDialogRepository } from "#lib/store.svelte.ts";
  import CivilizationLevelMark from "./CivilizationLevelMark.svelte";

  let {
    player,
    label,
    additionalClass = "",
  }: { player: Side; label: string; additionalClass?: string } = $props();

  let toneClass = $derived(
    player === Player.SELF
      ? "border-player-self text-player-self"
      : "border-player-opponent text-player-opponent",
  );
  let level = $derived(CivilizationService.level(player));
  let ariaLabel = $derived(
    m.civilization_badge_title({ player: label, level: romanNumeral(level) }),
  );

  let isLevelingUp = $state(false);
  let previousLevel: number | undefined;
  $effect(() => {
    const current = level;
    const leveledUp = previousLevel !== undefined && current > previousLevel;
    previousLevel = current;
    if (!leveledUp) return;
    isLevelingUp = true;
    const timer = setTimeout(() => (isLevelingUp = false), LEVEL_UP_ANIMATION_MS);
    return () => clearTimeout(timer);
  });
</script>

<!-- Same box as PlayerIdentityBadge so both badges line up. -->
<button
  type="button"
  class="bg-civilization flex cursor-pointer items-center rounded-lg border-2 px-1 py-1.5 text-2xl leading-none font-bold {toneClass} {isLevelingUp
    ? 'animate-level-up'
    : ''} {additionalClass}"
  title={ariaLabel}
  aria-label={ariaLabel}
  onclick={() => CivilizationDialogRepository.open(player)}
>
  <CivilizationLevelMark {level} iconSize={22} gapClass="gap-1" fixedWidth animated />
</button>
