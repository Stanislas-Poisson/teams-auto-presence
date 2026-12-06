import { createPinia } from 'pinia'
import { type Component, createApp, watch, watchEffect } from 'vue'
import {
  type RouteRecordRaw,
  START_LOCATION,
  createRouter,
  createWebHashHistory,
} from 'vue-router'
import { languageOf } from '../locales/languages'
import { useLogStore } from '../stores/log'
import { useSettingsStore } from '../stores/settings'
import '../styles/main.scss'
import { applyAppearance } from './appearance'
import { api } from './browser'
import { pageLanguage, resolveLocale, selectLanguage } from './i18n'

// Starts a page of the extension: the stores, with the settings read from the storage before anything is drawn,
// then the page itself. Every page calls this, so a store or a plugin is added here once.
//
// A page that has several views gives its routes. The history is in the hash (#/about): the page of an extension has
// one fixed address and no server to answer another one.
export async function mountApp(
  root: Component,
  routes: RouteRecordRaw[] = [],
  selector = '#app',
): Promise<void> {
  const pinia = createPinia()
  const app = createApp(root).use(pinia)

  if (routes.length > 0) {
    const router = createRouter({ history: createWebHashHistory(), routes })
    // A view that changes is announced to a screen reader and starts at the top: the focus goes to the main area.
    // Not when the page opens: the focus stays where the browser puts it, so that the first stop of the keyboard is
    // the first link of the navigation.
    router.afterEach((_to, from) => {
      if (from !== START_LOCATION) {
        document.getElementById('main')?.focus()
      }
    })
    app.use(router)
  }

  const settings = useSettingsStore(pinia)
  await settings.start()
  await useLogStore(pinia).start()

  // The texts are read before the page is drawn, then again when the setting changes. On "auto" the language is the
  // closest one to the browser's.
  const uiLanguage = api.i18n.getUILanguage()
  await selectLanguage(settings.locale, uiLanguage)
  watch(
    () => settings.locale,
    (locale) => {
      void selectLanguage(locale, uiLanguage)
    },
  )

  watchEffect(() => {
    const locale = resolveLocale(settings.locale, uiLanguage)
    document.documentElement.lang = pageLanguage(locale)
    document.documentElement.dir = languageOf(locale)?.dir ?? 'ltr'
  })

  // The look follows the settings, on every page: the style sheet answers to the attributes of the root element.
  watchEffect(() => {
    applyAppearance(document.documentElement, settings)
  })

  app.mount(selector)
}
