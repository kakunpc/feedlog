<script setup lang="ts">
defineProps<{ items: Milestone[]; selected: string[]; busy?: boolean }>()
defineEmits<{ toggle: [item: Milestone] }>()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <button type="button" class="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-secondary">
        <Icon name="lucide:flag" size="14" />
        {{ $t('milestone.title') }}
        <span v-if="selected.length" class="text-primary">{{ selected.length }}</span>
        <Icon name="lucide:chevron-down" size="14" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" class="max-h-72 w-60 overflow-y-auto">
      <slot />
      <DropdownMenuItem
        v-for="item in items" :key="item.id"
        :disabled="busy" class="cursor-pointer gap-2"
        role="menuitemcheckbox" :aria-checked="selected.includes(item.id)"
        @select.prevent="$emit('toggle', item)"
      >
        <span class="w-4 shrink-0"><Icon v-if="selected.includes(item.id)" name="lucide:check" size="15" /></span>
        <MilestoneBadge :item="item" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
