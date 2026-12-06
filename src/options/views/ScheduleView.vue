<script setup lang="ts">
import { FormButton, FormSelect, FormTime } from '@zairakai/vue-components'
import { computed, reactive, ref, watch } from 'vue'
import { t } from '../../shared/i18n'
import {
  DEFAULT_CONFIG,
  type PresenceConfig,
  STATUSES,
  formatTime,
  isInOrder,
  parseTime,
} from '../../shared/presence'
import { useSettingsStore } from '../../stores/settings'

const settings = useSettingsStore()
const message = ref('')
const error = ref('')

// What is typed is kept apart from the settings until Save: the times are checked together (they must follow the order of
// the day), and a time that is half typed must not be taken for the schedule.
const draft = reactive({
  workStart: '',
  lunchStart: '',
  lunchEnd: '',
  workEnd: '',
  statusDuringWork: DEFAULT_CONFIG.statusDuringWork,
  statusDuringLunch: DEFAULT_CONFIG.statusDuringLunch,
  statusAfterWork: DEFAULT_CONFIG.statusAfterWork,
})

function fill(config: PresenceConfig): void {
  draft.workStart = formatTime(config.schedule.workStart)
  draft.lunchStart = formatTime(config.schedule.lunchStart)
  draft.lunchEnd = formatTime(config.schedule.lunchEnd)
  draft.workEnd = formatTime(config.schedule.workEnd)
  draft.statusDuringWork = config.statusDuringWork
  draft.statusDuringLunch = config.statusDuringLunch
  draft.statusAfterWork = config.statusAfterWork
}

// The draft follows the settings: when the page opens, and when another page changes them.
watch(() => settings.config, fill, { immediate: true, deep: true })

const statuses = computed(() =>
  Object.fromEntries(STATUSES.map((status) => [status, t(`status.${status}`)])),
)

function save(): void {
  message.value = ''
  error.value = ''

  const times = {
    workStart: parseTime(draft.workStart),
    lunchStart: parseTime(draft.lunchStart),
    lunchEnd: parseTime(draft.lunchEnd),
    workEnd: parseTime(draft.workEnd),
  }

  if (
    !times.workStart ||
    !times.lunchStart ||
    !times.lunchEnd ||
    !times.workEnd
  ) {
    error.value = t('schedule.errorFill')

    return
  }

  const schedule = {
    workStart: times.workStart,
    lunchStart: times.lunchStart,
    lunchEnd: times.lunchEnd,
    workEnd: times.workEnd,
  }

  if (!isInOrder(schedule)) {
    error.value = t('schedule.errorOrder')

    return
  }

  settings.config = {
    schedule,
    statusDuringWork: draft.statusDuringWork,
    statusDuringLunch: draft.statusDuringLunch,
    statusAfterWork: draft.statusAfterWork,
  }
  message.value = t('options.saved')
}

function reset(): void {
  error.value = ''
  settings.config = structuredClone(DEFAULT_CONFIG)
  message.value = t('schedule.resetDone')
}
</script>

<template>
  <h2>{{ t('schedule.title') }}</h2>
  <p>{{ t('schedule.help') }}</p>
  <fieldset class="setting">
    <legend>{{ t('schedule.times') }}</legend>
    <FormTime
      id="workStart"
      v-model="draft.workStart"
      name="workStart"
      :label="t('schedule.workStart')"
    />
    <FormTime
      id="lunchStart"
      v-model="draft.lunchStart"
      name="lunchStart"
      :label="t('schedule.lunchStart')"
    />
    <FormTime
      id="lunchEnd"
      v-model="draft.lunchEnd"
      name="lunchEnd"
      :label="t('schedule.lunchEnd')"
    />
    <FormTime
      id="workEnd"
      v-model="draft.workEnd"
      name="workEnd"
      :label="t('schedule.workEnd')"
    />
    <p class="hint">{{ t('schedule.order') }}</p>
  </fieldset>
  <fieldset class="setting">
    <legend>{{ t('schedule.statuses') }}</legend>
    <FormSelect
      id="statusDuringWork"
      v-model="draft.statusDuringWork"
      name="statusDuringWork"
      :label="t('schedule.duringWork')"
      :options="statuses"
    />
    <FormSelect
      id="statusDuringLunch"
      v-model="draft.statusDuringLunch"
      name="statusDuringLunch"
      :label="t('schedule.duringLunch')"
      :options="statuses"
    />
    <FormSelect
      id="statusAfterWork"
      v-model="draft.statusAfterWork"
      name="statusAfterWork"
      :label="t('schedule.afterWork')"
      :options="statuses"
    />
    <p class="hint">{{ t('schedule.afterWorkHelp') }}</p>
  </fieldset>
  <div class="actions">
    <FormButton id="save" type="button" @click="save">{{
      t('schedule.save')
    }}</FormButton>
    <FormButton id="reset" type="button" @click="reset">{{
      t('schedule.reset')
    }}</FormButton>
  </div>
  <p v-if="error" id="error" role="alert">{{ error }}</p>
  <p class="visually-hidden" role="status" aria-live="polite">{{ message }}</p>
</template>
