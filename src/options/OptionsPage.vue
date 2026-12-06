<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { t } from '../shared/i18n'
</script>

<template>
  <header>
    <div class="brand">
      <img
        class="brand-icon"
        src="/icons/icon-48.png"
        alt=""
        width="40"
        height="40"
      />
      <h1>{{ t('ext.name') }}</h1>
    </div>
    <!-- The link of the current view gets aria-current="page" from the router. -->
    <nav :aria-label="t('options.navigation')">
      <RouterLink :to="{ name: 'schedule' }">{{
        t('schedule.title')
      }}</RouterLink>
      <RouterLink :to="{ name: 'general' }">{{
        t('options.title')
      }}</RouterLink>
      <RouterLink :to="{ name: 'appearance' }">{{
        t('appearance.title')
      }}</RouterLink>
      <RouterLink :to="{ name: 'debug' }">{{ t('debug.title') }}</RouterLink>
      <RouterLink :to="{ name: 'about' }">{{ t('options.about') }}</RouterLink>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
</template>
