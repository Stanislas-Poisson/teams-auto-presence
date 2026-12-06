<script setup lang="ts">
import { ICONS, type IconName } from './icons'

defineProps<{ href: string; icon: IconName; label: string }>()
</script>

<template>
  <a
    class="badge"
    :class="`badge-${icon}`"
    :href="href"
    target="_blank"
    rel="noopener"
  >
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      :fill="ICONS[icon].outline ? 'none' : 'currentColor'"
      :stroke="ICONS[icon].outline ? 'currentColor' : 'none'"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path :d="ICONS[icon].path" />
    </svg>
    {{ label }}
  </a>
</template>
