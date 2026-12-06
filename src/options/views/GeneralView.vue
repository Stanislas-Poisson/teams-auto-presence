<script setup lang="ts">
import { FormSelect, FormSwitch } from '@zairakai/vue-components'
import { computed, ref, watch } from 'vue'
import { LANGUAGES, languageOf } from '../../locales/languages'
import { api } from '../../shared/browser'
import { resolveLocale, t } from '../../shared/i18n'
import {
  TRANSLATION_REPOSITORY,
  translationFileUrl,
  translationReportUrl,
} from '../../shared/links'
import { useSettingsStore } from '../../stores/settings'

const settings = useSettingsStore()
const status = ref('')

// The choice of the language is for an extension that has more than one: with a single language there is nothing to
// choose. Each language is named in its own language, whatever the language of the page.
const choosable = LANGUAGES.length > 1
const languages = computed(() => ({
  auto: t('options.languageAuto'),
  ...Object.fromEntries(
    LANGUAGES.map((language) => [language.code, language.name]),
  ),
}))

// The language in use, when nobody who speaks it has checked the texts yet.
const unreviewed = computed(() => {
  const language = languageOf(
    resolveLocale(settings.locale, api.i18n.getUILanguage()),
  )

  return language && !language.reviewed ? language : null
})

// The change is written by the store; the page only says it, for a screen reader.
watch(
  () => [settings.enabled, settings.locale, settings.debug],
  () => {
    status.value = t('options.saved')
  },
)
</script>

<template>
  <h2>{{ t('options.title') }}</h2>
  <div class="setting">
    <FormSwitch
      v-model="settings.enabled"
      name="enabled"
      :label="t('options.enabled')"
    />
    <p class="hint">{{ t('options.enabledHelp') }}</p>
  </div>
  <div v-if="choosable" class="setting">
    <FormSelect
      v-model="settings.locale"
      id="locale"
      name="locale"
      :label="t('options.language')"
      :options="languages"
    />
    <p v-if="unreviewed" id="language-unreviewed" class="hint">
      {{ t('options.languageUnreviewed') }}
      <template v-if="TRANSLATION_REPOSITORY">
        <a
          :href="translationReportUrl(unreviewed.code)"
          target="_blank"
          rel="noopener"
          >{{ t('options.languageReport') }}</a
        >
        ·
        <a
          :href="translationFileUrl(unreviewed.code)"
          target="_blank"
          rel="noopener"
          >{{ t('options.languageEdit') }}</a
        >
      </template>
    </p>
  </div>
  <div class="setting">
    <FormSwitch
      v-model="settings.debug"
      name="debug"
      :label="t('options.debug')"
    />
    <p class="hint">{{ t('options.debugHelp') }}</p>
  </div>
  <!-- Read by a screen reader when a setting is saved. -->
  <p class="visually-hidden" role="status" aria-live="polite">{{ status }}</p>
</template>
