<script setup lang="ts">
import { FormButton, FormSwitch } from '@zairakai/vue-components'
import { computed, onMounted, ref } from 'vue'
import { api } from '../shared/browser'
import { t } from '../shared/i18n'
import { NS, type Status } from '../shared/presence'
import { teamsUrls } from '../shared/teams'
import { usePresenceStore } from '../stores/presence'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()
const presence = usePresenceStore()
const message = ref('')

onMounted(() => {
  void presence.start()
})

const name = (status: Status | null | undefined): string =>
  status ? t(`status.${status}`) : '-'

const runtime = computed(() => presence.runtime)

// A message stays a few seconds: it is for a screen reader, and for a person who looked away.
function say(text: string, seconds = 2): void {
  message.value = text
  setTimeout(() => {
    message.value = ''
  }, seconds * 1000)
}

async function resume(): Promise<void> {
  const tabs = await api.tabs.query({ url: teamsUrls() })

  if (tabs.length === 0) {
    say(t('popup.noTab'))

    return
  }

  for (const tab of tabs) {
    if (tab.id !== undefined) {
      void api.tabs.sendMessage(tab.id, {
        ns: NS,
        type: 'action',
        name: 'resumeAutomation',
      })
    }
  }

  say(t('popup.resumeSent'))
}

async function grant(): Promise<void> {
  if (await presence.grantAccess()) {
    say(t('popup.accessGranted'), 4)
  }
}
</script>

<template>
  <main class="popup">
    <h1>{{ t('ext.name') }}</h1>
    <p v-if="!settings.enabled" id="off" role="status">
      {{ t('popup.off') }}
    </p>
    <div v-if="!presence.access" id="accessBanner" role="status">
      <p>{{ t('popup.accessNeeded') }}</p>
      <FormButton id="grantAccess" type="button" @click="grant">{{
        t('popup.grantAccess')
      }}</FormButton>
    </div>
    <p v-if="runtime?.paused" id="pauseBanner" role="status">
      {{ t('popup.paused') }}
    </p>
    <dl>
      <div>
        <dt>{{ t('popup.target') }}</dt>
        <dd id="target">{{ name(runtime?.target) }}</dd>
      </div>
      <div>
        <dt>{{ t('popup.lastApplied') }}</dt>
        <dd id="lastApplied">{{ name(runtime?.lastApplied) }}</dd>
      </div>
      <div>
        <dt>{{ t('popup.token') }}</dt>
        <dd id="tokenText">
          {{
            runtime?.skypeTokenCaptured
              ? t('popup.captured')
              : t('popup.notCaptured')
          }}
        </dd>
      </div>
    </dl>
    <FormButton
      id="resume"
      type="button"
      :disabled="!runtime?.paused"
      @click="resume"
      >{{ t('popup.resume') }}</FormButton
    >
    <FormSwitch
      v-model="settings.debug"
      name="debug"
      :label="t('popup.debug')"
    />
    <FormButton
      id="openOptions"
      type="button"
      @click="api.runtime.openOptionsPage()"
      >{{ t('popup.configure') }}</FormButton
    >
    <p class="visually-hidden" role="status" aria-live="polite">
      {{ message }}
    </p>
  </main>
</template>
