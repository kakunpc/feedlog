<script setup lang="ts">
import { toast } from 'vue-sonner'

definePageMeta({ layout: 'dashboard', middleware: 'admin' })
const { t } = useI18n()
const { confirm } = useConfirmDialog()
const { canModerate } = usePermission(computed(() => undefined), 'post')
const { data: items, refresh } = await useFetch<Milestone[]>('/api/milestones')
const editing = ref<string>()
const name = ref('')
const palette = [
  '#E11D48', '#EA580C', '#F59E0B', '#FDE047', '#A3E635', '#16A34A', '#0D9488', '#06B6D4',
  '#38BDF8', '#2563EB', '#4F46E5', '#9333EA', '#D946EF', '#F472B6', '#A16207', '#64748B',
]

function randomColor(previous?: string) {
  const choices = palette.filter(hex => hex !== previous?.toUpperCase())
  const used = new Set(items.value?.map(item => item.color.toUpperCase()))
  const unused = choices.filter(hex => !used.has(hex))
  const pool = unused.length ? unused : choices
  return pool[Math.floor(Math.random() * pool.length)]!
}

// Reuse the server's choice during hydration, then draw again on the next visit.
const color = useState('milestone-form-color', () => randomColor())
onUnmounted(() => clearNuxtState('milestone-form-color'))
const valid = computed(() => /^#[0-9a-f]{6}$/i.test(color.value))
const busy = ref(false)
const input = ref<HTMLInputElement>()

function edit(item?: Milestone) {
  editing.value = item?.id
  name.value = item?.name ?? ''
  color.value = item?.color ?? randomColor(color.value)
  input.value?.focus()
}

async function save() {
  if (busy.value || !valid.value || !name.value.trim()) return
  busy.value = true
  try {
    const path = '/api/admin/milestones'
    await useApiFetch(editing.value ? `${path}/${editing.value}` : path, {
      method: editing.value ? 'PATCH' : 'POST',
      body: { name: name.value.trim(), color: color.value },
    })
    edit()
    await refresh()
  } catch (error) {
    toast.error(t((error as { status?: number }).status === 409 ? 'milestone.duplicate' : 'milestone.failed'))
  } finally {
    busy.value = false
  }
}

async function remove(item: Milestone) {
  if (!await confirm({
    title: t('common.delete') + ' · ' + item.name,
    description: t('milestone.remove'),
    confirmText: t('common.delete'),
    variant: 'destructive',
  })) return
  busy.value = true
  try {
    await useApiFetch(`/api/admin/milestones/${item.id}`, { method: 'DELETE' })
    if (editing.value === item.id) edit()
    await refresh()
  } catch {
    toast.error(t('milestone.failed'))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="dashboard-panel-page-header">
      <h2 class="font-heading text-lg font-bold">{{ $t('milestone.title') }}</h2>
    </header>
    <div class="flex-1 overflow-y-auto">
      <div class="dashboard-panel-container dashboard-panel-stack">
        <form v-if="canModerate" class="dashboard-panel space-y-4 p-5" @submit.prevent="save">
          <div class="flex flex-wrap items-center gap-3">
            <h3 class="text-sm font-bold">{{ editing ? $t('common.edit') : $t('milestone.create') }}</h3>
            <MilestoneBadge v-if="valid && name.trim()" :item="{ name: name.trim(), color }" />
          </div>
          <div class="flex flex-wrap items-end gap-3">
            <label class="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold">
              {{ $t('common.name') }}
              <input ref="input" v-model="name" required maxlength="80" placeholder="v2.0" class="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            </label>
            <label class="flex flex-col gap-1 text-xs font-semibold">
              {{ $t('milestone.color') }}
              <span class="flex items-center gap-2">
                <input type="color" :value="valid ? color : '#ffffff'" :aria-label="$t('milestone.color')" class="size-10 cursor-pointer rounded-lg border border-border bg-background p-1" @input="color = ($event.target as HTMLInputElement).value.toUpperCase()">
                <input v-model.trim="color" aria-label="HEX" required pattern="#[0-9A-Fa-f]{6}" placeholder="#FFFFFF" class="h-10 w-28 rounded-lg border border-border bg-background px-3 font-mono text-sm invalid:border-red-500">
              </span>
            </label>
            <button v-if="editing" type="button" :disabled="busy" class="h-10 px-3 text-sm" @click="edit()">{{ $t('common.cancel') }}</button>
            <button :disabled="busy || !valid || !name.trim()" class="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-50">{{ editing ? $t('common.save') : $t('milestone.create') }}</button>
          </div>
          <fieldset class="min-w-0">
            <legend class="mb-2 text-xs font-semibold">{{ $t('milestone.palette') }}</legend>
            <div class="grid max-w-xs grid-cols-8 gap-y-1 sm:flex sm:max-w-none sm:flex-wrap sm:gap-1">
              <button
                v-for="hex in palette" :key="hex" type="button"
                :title="hex" :aria-label="hex" :aria-pressed="color.toUpperCase() === hex"
                class="flex h-8 w-full sm:w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-primary"
                @click="color = hex"
              >
                <span
                  class="size-6 rounded-full border border-foreground/10 transition-transform hover:scale-110"
                  :class="{ 'ring-2 ring-foreground ring-offset-2 ring-offset-card': color.toUpperCase() === hex }"
                  :style="{ backgroundColor: hex }"
                />
              </button>
            </div>
          </fieldset>
        </form>
        <ul class="dashboard-panel divide-y divide-border">
          <li v-for="item in items" :key="item.id" class="flex items-center gap-3 px-5 py-4">
            <div class="min-w-0 flex-1"><MilestoneBadge :item="item" /></div>
            <code class="text-xs text-muted-foreground">{{ item.color }}</code>
            <template v-if="canModerate">
              <button class="text-xs font-semibold hover:underline" :disabled="busy" @click="edit(item)">{{ $t('common.edit') }}</button>
              <button class="text-xs font-semibold text-red-600 hover:underline" :disabled="busy" @click="remove(item)">{{ $t('common.delete') }}</button>
            </template>
          </li>
          <li v-if="!items?.length" class="p-6 text-center text-sm text-muted-foreground">{{ $t('milestone.empty') }}</li>
        </ul>
      </div>
    </div>
  </div>
</template>
