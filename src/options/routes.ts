import type { RouteRecordRaw } from 'vue-router'

// The views of the options page. Each one is loaded when it is first shown.
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'schedule',
    component: () => import('./views/ScheduleView.vue'),
  },
  {
    path: '/settings',
    name: 'general',
    component: () => import('./views/GeneralView.vue'),
  },
  {
    path: '/appearance',
    name: 'appearance',
    component: () => import('./views/AppearanceView.vue'),
  },
  {
    path: '/debug',
    name: 'debug',
    component: () => import('./views/DebugView.vue'),
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('./views/AboutView.vue'),
  },
]
