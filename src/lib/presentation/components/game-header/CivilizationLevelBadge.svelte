<script lang="ts">
  import { fly } from "svelte/transition";
  import { Player, type Side } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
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

<button
  type="button"
  class="bg-player-card-surface flex cursor-pointer items-baseline rounded-lg border-2 px-2 py-1.5 leading-none font-bold {toneClass} {isLevelingUp
    ? 'animate-level-up'
    : ''} {additionalClass}"
  title={m.civilization_open({ player: label })}
  aria-label={`${m.civilization_open({ player: label })}: ${m.civilization_level({ level })}`}
  onclick={() => CivilizationDialogRepository.open(player)}
>
  <span class="text-sm">{m.civilization_level_prefix()}</span>
  <span class="grid overflow-hidden text-2xl">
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
