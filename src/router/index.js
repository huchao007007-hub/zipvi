import { createRouter, createWebHistory } from 'vue-router'
import ArchiveViewer from '../views/ArchiveViewer.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/view-archive'
    },
    {
      path: '/view-archive',
      name: 'ArchiveViewer',
      component: ArchiveViewer
    }
  ]
})

export default router


