<script lang="ts">
  import { fly } from "svelte/transition";
  import { Player, type Side } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
  import Icon from "#lib/presentation/components/primitives/Icon.svelte";
  import { LEVEL_UP_ANIMATION_MS, LEVEL_UP_NUMBER_TRAVEL_PX } from "#lib/presentation/layout.ts";
  import { CivilizationService } from "#lib/services/CivilizationService.ts";
  import { CivilizationDialogRepository } from "#lib/store.svelte.ts";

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
    `${m.civilization_open({ player: label })}: ${m.civilization_level({ level })}`,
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
  class="bg-civilization flex cursor-pointer items-end gap-1 rounded-lg border-2 px-1 py-1.5 {toneClass} {isLevelingUp
    ? 'animate-level-up'
    : ''} {additionalClass}"
  title={ariaLabel}
  aria-label={ariaLabel}
  onclick={() => CivilizationDialogRepository.open(player)}
>
  <Icon icon="account_balance" size={22} />
  <!-- Tabular digits keep the width fixed while the number changes. -->
  <span class="grid overflow-hidden pe-1 text-2xl leading-none font-bold tabular-nums">
    {#key level}
      <span
        class="col-start-1 row-start-1"
        in:fly={{ y: LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
        out:fly={{ y: -LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
      >
        {level}
      </span>
    {/key}
  </span>
</button>
