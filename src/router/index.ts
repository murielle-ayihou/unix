import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/DashboardView.vue') },
    { path: '/parcours', name: 'path', component: () => import('@/views/PathView.vue') },
    { path: '/lecon/:id', name: 'lesson', component: () => import('@/views/LessonView.vue'), props: true },
    { path: '/terminal', name: 'terminal', component: () => import('@/views/TerminalView.vue') },
    { path: '/memo', name: 'memo', component: () => import('@/views/MemoView.vue') },
    { path: '/badges', name: 'badges', component: () => import('@/views/BadgesView.vue') },
    { path: '/reglages', name: 'settings', component: () => import('@/views/SettingsView.vue') },
    { path: '/td', name: 'td', component: () => import('@/views/PracticeView.vue'), props: { kind: 'td' } },
    { path: '/tp', name: 'tp', component: () => import('@/views/PracticeView.vue'), props: { kind: 'tp' } },
    { path: '/quiz', name: 'quiz', component: () => import('@/views/SoonView.vue'), props: { feature: 'quiz' } },
    { path: '/flashcards', name: 'flashcards', component: () => import('@/views/SoonView.vue'), props: { feature: 'flashcards' } },
    { path: '/scripts', name: 'scripts', component: () => import('@/views/SoonView.vue'), props: { feature: 'scripts' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
