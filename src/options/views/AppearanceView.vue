<script setup lang="ts">
import { FormSelect } from '@zairakai/vue-components'
import { computed } from 'vue'
import { t } from '../../shared/i18n'
import {
  CONTRASTS,
  MOTIONS,
  TEXT_SCALES,
  TEXT_SPACINGS,
  VISIONS,
} from '../../shared/settings'
import { THEMES } from '../../shared/themes'
import { useSettingsStore } from '../../stores/settings'

const settings = useSettingsStore()

// The options of a list: the value, and its name in the language of the page.
const named = (group: string, values: readonly string[]) =>
  Object.fromEntries(
    values.map((value) => [value, t(`appearance.${group}.${value}`)]),
  )

const themes = computed(() =>
  named('theme', ['auto', ...THEMES.map((theme) => theme.id)]),
)
const visions = computed(() => named('vision', VISIONS))
const contrasts = computed(() => named('contrast', CONTRASTS))
const motions = computed(() => named('motion', MOTIONS))
const spacings = computed(() => named('spacing', TEXT_SPACINGS))
const scales = Object.fromEntries(
  TEXT_SCALES.map((scale) => [scale, `${String(scale)} %`]),
)

const states = [
  ['primary', '🔵'],
  ['success', '✅'],
  ['warning', '⚠️'],
  ['error', '❌'],
  ['info', 'ℹ️'],
] as const
const notices = states.slice(1)

// A list gives its value as text: the size is a number in the settings.
const scale = computed({
  get: () => String(settings.textScale),
  set: (value: string) => {
    settings.textScale = Number(value)
  },
})
</script>

<template>
  <h2>{{ t('appearance.title') }}</h2>
  <p>{{ t('appearance.help') }}</p>
  <div class="setting">
    <FormSelect
      v-model="settings.theme"
      id="theme"
      name="theme"
      :label="t('appearance.themeLabel')"
      :options="themes"
    />
  </div>
  <div class="setting">
    <FormSelect
      v-model="settings.vision"
      id="vision"
      name="vision"
      :label="t('appearance.visionLabel')"
      :options="visions"
    />
  </div>
  <div class="setting">
    <FormSelect
      v-model="settings.contrast"
      id="contrast"
      name="contrast"
      :label="t('appearance.contrastLabel')"
      :options="contrasts"
    />
  </div>
  <div class="setting">
    <FormSelect
      v-model="settings.motion"
      id="motion"
      name="motion"
      :label="t('appearance.motionLabel')"
      :options="motions"
    />
  </div>
  <div class="setting">
    <FormSelect
      v-model="scale"
      id="textScale"
      name="textScale"
      :label="t('appearance.scaleLabel')"
      :options="scales"
    />
  </div>
  <div class="setting">
    <FormSelect
      v-model="settings.textSpacing"
      id="textSpacing"
      name="textSpacing"
      :label="t('appearance.spacingLabel')"
      :options="spacings"
    />
  </div>
  <section class="preview" aria-labelledby="preview-title">
    <h3 id="preview-title">{{ t('appearance.previewTitle') }}</h3>
    <p class="hint">{{ t('appearance.previewHelp') }}</p>
    <p>{{ t('appearance.previewText') }}</p>
    <!-- A sample of the controls: inert, so that none of them is a stop of the keyboard or a link that leads away. -->
    <p class="preview-actions" inert>
      <a href="#preview-title">{{ t('appearance.previewLink') }}</a>
      <button type="button" class="preview-main">
        {{ t('appearance.previewPrimary') }}
      </button>
      <button type="button">{{ t('appearance.previewSecondary') }}</button>
    </p>
    <!-- The state is told by a symbol and a word, never by the colour alone. -->
    <ul class="palette" :aria-label="t('appearance.palette')">
      <li
        v-for="[key, symbol] in states"
        :key="key"
        :class="`chip state-${key}`"
      >
        <span class="symbol" aria-hidden="true">{{ symbol }}</span>
        {{ t(`appearance.${key}`) }}
      </li>
    </ul>
    <div class="notices">
      <p
        v-for="[key, symbol] in notices"
        :key="key"
        :class="`notice state-${key}`"
      >
        <span class="symbol" aria-hidden="true">{{ symbol }}</span>
        <span>
          <strong>{{ t(`appearance.${key}`) }}.</strong>
          {{ t(`appearance.${key}Text`) }}
        </span>
      </p>
    </div>
  </section>
</template>
