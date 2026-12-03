<script lang="ts">
  import { fly } from "svelte/transition";
  import { CIVILIZATION_MAX_LEVEL } from "#lib/domain/model.ts";
  import Icon from "#lib/presentation/components/primitives/Icon.svelte";
  import { romanNumeral } from "#lib/presentation/labels.ts";
  import { LEVEL_UP_ANIMATION_MS, LEVEL_UP_NUMBER_TRAVEL_PX } from "#lib/presentation/layout.ts";
  import { LevelNumeralStyleRepository } from "#lib/store.svelte.ts";

  let {
    level,
    iconSize,
    gapClass = "gap-0.5",
    fixedWidth = false,
    animated = false,
  }: {
    level: number;
    iconSize: number;
    gapClass?: string;
    /** Reserves the widest level so the width never changes. */
    fixedWidth?: boolean;
    animated?: boolean;
  } = $props();

  let fontClass = $derived(LevelNumeralStyleRepository.isSerif() ? "font-serif" : "");
</script>

<span class="inline-flex items-center {gapClass}">
  <Icon icon="account_balance" size={iconSize} />
  <span class="grid justify-items-center overflow-hidden {fontClass}">
    {#if fixedWidth}
      <span class="invisible col-start-1 row-start-1" aria-hidden="true">
        {romanNumeral(CIVILIZATION_MAX_LEVEL)}
      </span>
    {/if}
    {#if animated}
      {#key level}
        <span
          class="col-start-1 row-start-1"
          in:fly={{ y: LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
          out:fly={{ y: -LEVEL_UP_NUMBER_TRAVEL_PX, duration: LEVEL_UP_ANIMATION_MS / 2 }}
        >
          {romanNumeral(level)}
        </span>
      {/key}
    {:else}
      <span class="col-start-1 row-start-1">{romanNumeral(level)}</span>
    {/if}
  </span>
</span>
