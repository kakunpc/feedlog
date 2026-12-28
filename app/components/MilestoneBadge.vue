<script setup lang="ts">
const props = defineProps<{ item: Pick<Milestone, 'name' | 'color'> }>()

// Pick the higher contrast foreground for the exact background chosen by the admin.
const foreground = computed(() => {
  const channel = (start: number) => {
    const c = Number.parseInt(props.item.color.slice(start, start + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
  return luminance > 0.179 ? '#000' : '#fff'
})
</script>

<template>
  <span
    class="inline-block max-w-full truncate rounded-full border border-foreground/15 px-2 py-0.5 text-[11px] font-semibold leading-4"
    :style="{ backgroundColor: item.color, color: foreground }"
    :title="item.name"
  >{{ item.name }}</span>
</template>
