<script lang="ts">
  import { fly } from "svelte/transition";
  import { Player, type Side } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
  import Icon from "#lib/presentation/components/primitives/Icon.svelte";
  import { LEVEL_UP_ANIMATION_MS, LEVEL_UP_NUMBER_TRAVEL_PX } from "#lib/presentation/layout.ts";
  import { CivilizationService } from "#lib/services/CivilizationService.ts";
  import { CivilizationDialogRepository } from "#lib/store.svelte.ts";

  interface Props {
    player: Side;
    label: string;
    resource?: number;
    additionalClass?: string;
    compact?: boolean;
    previewCost?: number;
  }

  let {
    player,
    label,
    resource,
    additionalClass = "",
    compact = false,
    previewCost,
  }: Props = $props();

  let isFirstPlayer = $derived(player === Player.SELF);
  let toneClass = $derived(
    isFirstPlayer
      ? "border-player-self text-player-self"
      : "border-player-opponent text-player-opponent",
  );
  let level = $derived(CivilizationService.level(player));
  let ariaLabel = $derived(
    [label, resource, m.civilization_level({ level })].filter((v) => v !== undefined).join(": "),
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

<button
  type="button"
  class="bg-resource flex cursor-pointer items-end gap-y-2 rounded-lg border-2 px-1 py-1.5 {toneClass} {isLevelingUp
    ? 'animate-level-up'
    : ''} {additionalClass}"
  title={compact ? label : m.civilization_open({ player: label })}
  aria-label={ariaLabel}
  onclick={() => CivilizationDialogRepository.open(player)}
>
  <Icon icon="home" size={22} />

  {#if resource !== undefined}
    {#if !compact}
      <span class="mb-1 text-sm leading-none font-semibold">{label}</span>
    {/if}
    <span class="relative ms-2 flex min-w-12 items-start justify-end pe-5">
      <span class="text-2xl leading-none font-bold">{resource}</span>
      {#if previewCost !== undefined}
        <span class="absolute top-0 right-0 text-xs leading-none font-semibold">
          -{previewCost}
        </span>
      {/if}
    </span>
  {:else}
    <span class="mb-1 text-sm font-semibold">{label}</span>
  {/if}

  <span
    class="bg-surface text-onsurface dark:bg-surface-dark dark:text-onsurface-dark ms-1 grid self-center overflow-hidden rounded-md px-1 py-0.5 text-xs leading-none font-bold"
  >
    {#key level}
      <span
        class="col-start-1 row-start-1"
        in:fly={{ y: LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
        out:fly={{ y: -LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
      >
        {m.civilization_level({ level })}
      </span>
    {/key}
  </span>
</button>
