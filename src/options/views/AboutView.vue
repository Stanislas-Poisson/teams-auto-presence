<script setup lang="ts">
import { computed } from 'vue'
import { api } from '../../shared/browser'
import { t } from '../../shared/i18n'
import { REPOSITORY } from '../../shared/links'
import BadgeLink from '../BadgeLink.vue'

const version = api.runtime.getManifest().version
const repository = REPOSITORY
const project = computed(
  () =>
    [
      ['source', t('about.source'), repository],
      ['issues', t('about.issues'), `${repository}/issues`],
      ['privacy', t('about.privacy'), `${repository}/blob/main/PRIVACY.md`],
    ] as const,
)
const profiles = computed(
  () =>
    [
      ['website', t('about.website'), 'https://stanislas-poisson.fr'],
      ['github', 'GitHub', 'https://github.com/Stanislas-Poisson'],
      ['gitlab', 'GitLab', 'https://gitlab.com/Stanislas-Poisson'],
      ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/stanislasp/'],
      ['twitch', 'Twitch', 'https://twitch.tv/zairakai'],
      ['linktree', 'Linktree', 'https://linktr.ee/Zairakai'],
      [
        'support',
        t('about.support'),
        'https://pots.lydia.me/collect/pots?id=18363-dons-stream',
      ],
    ] as const,
)
</script>

<template>
  <h2>{{ t('options.about') }}</h2>
  <p>{{ t('about.text') }}</p>
  <ul class="badges" :aria-label="t('about.project')">
    <li v-for="[icon, label, url] in project" :key="icon">
      <BadgeLink :icon="icon" :label="label" :href="url" />
    </li>
  </ul>
  <footer class="about-footer">
    <h3>{{ t('about.footerTitle') }}</h3>
    <p>
      <strong>{{ t('about.madeBy') }}</strong>
    </p>
    <p>{{ t('about.footerText') }}</p>
    <ul class="badges" :aria-label="t('about.profiles')">
      <li v-for="[icon, label, url] in profiles" :key="icon">
        <BadgeLink :icon="icon" :label="label" :href="url" />
      </li>
    </ul>
    <p class="hint">
      {{ t('about.version', { version }) }} · {{ t('about.licence') }} ·
      <a href="https://gitlab.com/zairakai" target="_blank" rel="noopener">{{
        t('about.group')
      }}</a>
    </p>
  </footer>
</template>
