<script lang="ts">
  import { GameApi } from "#lib/api/GameApi.ts";
  import { CIVILIZATION_CONDITIONS, type CivilizationCategory } from "#lib/domain/config.ts";
  import {
    CIVILIZATION_CONDITION_IDS,
    CIVILIZATION_MAX_LEVEL,
    PIECE_TYPES,
    pieceConfig,
    SIDES,
    type Side,
  } from "#lib/domain/model.ts";
  import { m } from "#lib/paraglide/messages.js";
  import HorizontalRadioGroup from "#lib/presentation/components/primitives/HorizontalRadioGroup.svelte";
  import Icon from "#lib/presentation/components/primitives/Icon.svelte";
  import IconButton from "#lib/presentation/components/primitives/IconButton.svelte";
  import IconText from "#lib/presentation/components/primitives/IconText.svelte";
  import {
    civilizationBonusLabel,
    civilizationCategoryLabel,
    civilizationConditionLabel,
    pieceTypeLabel,
    playerDisplayName,
  } from "#lib/presentation/labels.ts";
  import { CivilizationService } from "#lib/services/CivilizationService.ts";
  import { CivilizationDialogRepository, MatchControlRepository } from "#lib/store.svelte.ts";

  const TITLE_ID = "civilization-dialog-title";
  const CATEGORIES: CivilizationCategory[] = [
    ...new Set(CIVILIZATION_CONDITION_IDS.map((id) => CIVILIZATION_CONDITIONS[id].category)),
  ];
  const UNLOCK_LEVELS = [...new Set(PIECE_TYPES.map((t) => pieceConfig(t).requiredLevel))].sort(
    (a, b) => a - b,
  );

  let dialog = $state<HTMLDialogElement | undefined>(undefined);
  let openSide = $derived(CivilizationDialogRepository.getSide());
  let matchControl = $derived(MatchControlRepository.get());
  let achieved = $derived(openSide ? CivilizationService.achieved(openSide) : []);
  let level = $derived(openSide ? CivilizationService.level(openSide) : 0);
  let sideOptions = $derived(
    SIDES.map((side) => ({
      value: side,
      label: playerDisplayName(side, matchControl.controllers, matchControl.aiStrengths),
    })),
  );

  function close(): void {
    CivilizationDialogRepository.close();
  }

  function handleCancel(event: Event): void {
    event.preventDefault();
    close();
  }

  $effect(() => {
    if (!dialog) return;
    if (openSide && !dialog.open) dialog.showModal();
    else if (!openSide && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  aria-modal="true"
  aria-labelledby={TITLE_ID}
  class="fixed inset-0 z-2000 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-4"
  oncancel={handleCancel}
>
  {#if openSide}
    {@const side = openSide}
    <div class="flex h-full items-center justify-center">
      <div
        class="bg-surface dark:bg-surface-dark text-onsurface dark:text-onsurface-dark flex max-h-[85vh] w-full flex-col gap-4 overflow-y-auto rounded-2xl p-4 shadow-2xl sm:max-w-xl"
      >
        <div class="grid min-h-8 w-full grid-cols-[3rem_minmax(0,1fr)_3rem] items-center gap-3">
          <div aria-hidden="true"></div>
          <h2 id={TITLE_ID} class="text-center text-2xl leading-none font-bold">
            {m.civilization_title()}
          </h2>
          <IconButton
            icon="close"
            label={m.close_dialog()}
            onclick={close}
            additionalClass="place-self-center justify-self-end"
          />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <HorizontalRadioGroup
            options={sideOptions}
            value={side}
            onChange={(value) => CivilizationDialogRepository.open(value as Side)}
            name="civilization-side"
            ariaLabel={m.civilization_title()}
          />
          <span class="text-2xl font-bold">
            {m.civilization_level({ level })}<span class="text-base font-semibold opacity-60"
              >/{CIVILIZATION_MAX_LEVEL}</span
            >
          </span>
        </div>

        {#each CATEGORIES as category (category)}
          <section class="flex flex-col gap-2">
            <h3 class="text-sm font-bold opacity-70">{civilizationCategoryLabel(category)}</h3>
            {#each CIVILIZATION_CONDITION_IDS.filter((id) => CIVILIZATION_CONDITIONS[id].category === category) as id (id)}
              {@const isAchieved = achieved.includes(id)}
              {@const threshold = CIVILIZATION_CONDITIONS[id].threshold}
              <div
                class="border-outline dark:border-outline-dark flex items-center gap-3 rounded-xl border px-3 py-2 {isAchieved
                  ? 'bg-primary-variant/40 dark:bg-primary-variant-dark/40'
                  : 'bg-background dark:bg-background-dark'}"
              >
                <div class="flex min-w-0 flex-1 flex-col gap-1">
                  <IconText text={civilizationConditionLabel(id)} />
                  <span class="text-xs opacity-80">
                    <IconText text={civilizationBonusLabel(id)} iconSize={14} />
                  </span>
                </div>
                {#if isAchieved}
                  <span class="text-primary flex items-center gap-1 text-sm font-bold">
                    <Icon icon="task_alt" size={20} />
                    {m.civilization_achieved()}
                  </span>
                {:else}
                  <span class="text-sm font-semibold tabular-nums">
                    {Math.min(CivilizationService.progress(side, id), threshold)}/{threshold}
                  </span>
                  <!-- PROTOTYPE ONLY: achieve at once to try the effects. -->
                  <button
                    type="button"
                    class="border-outline dark:border-outline-dark cursor-pointer rounded-lg border px-2 py-1 text-xs"
                    onclick={() => GameApi.debugAchieveCondition(side, id)}
                  >
                    Achieve
                  </button>
                {/if}
              </div>
            {/each}
          </section>
        {/each}

        <section class="flex flex-col gap-2">
          <h3 class="text-sm font-bold opacity-70">{m.civilization_unlocks_title()}</h3>
          <div class="flex flex-wrap gap-2">
            {#each UNLOCK_LEVELS as unlockLevel (unlockLevel)}
              <div
                class="border-outline dark:border-outline-dark flex items-center gap-1 rounded-xl border px-2 py-1 {level >=
                unlockLevel
                  ? ''
                  : 'opacity-50'}"
              >
                <span class="text-xs font-bold">{m.civilization_level({ level: unlockLevel })}</span
                >
                {#if level < unlockLevel}
                  <Icon icon="lock" size={14} />
                {/if}
                {#each PIECE_TYPES.filter((t) => pieceConfig(t).requiredLevel === unlockLevel) as pieceType (pieceType)}
                  <span title={pieceTypeLabel(pieceType)} aria-label={pieceTypeLabel(pieceType)}>
                    <Icon icon={pieceConfig(pieceType).iconName} size={20} />
                  </span>
                {/each}
              </div>
            {/each}
          </div>
        </section>
      </div>
    </div>
  {/if}
</dialog>
