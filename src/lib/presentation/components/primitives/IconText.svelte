<script lang="ts">
  import Icon from "./Icon.svelte";

  /** Tokens in label texts that stand for an icon (e.g. "[resource]"). */
  const TOKEN_ICONS: Record<string, { icon: string; colorClass: string }> = {
    resource: { icon: "home", colorClass: "text-resource" },
    wall: { icon: "castle", colorClass: "text-wall" },
  };
  const TOKEN_PATTERN = /\[(resource|wall)\]/;

  let { text, iconSize = 16 }: { text: string; iconSize?: number } = $props();

  // split with a capture group alternates plain text and token names.
  let parts = $derived(text.split(TOKEN_PATTERN));
</script>

<span class="inline-flex flex-wrap items-center gap-x-0.5">
  {#each parts as part, index (index)}
    {#if index % 2 === 1}
      <Icon
        icon={TOKEN_ICONS[part].icon}
        size={iconSize}
        additionalClass={TOKEN_ICONS[part].colorClass}
      />
    {:else if part !== ""}
      <span>{part}</span>
    {/if}
  {/each}
</span>
