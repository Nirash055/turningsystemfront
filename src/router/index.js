import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import ProjectDeclare from '../views/ProjectDeclare.vue'
import ExpertReviews from '../views/ExpertReviews.vue' // 必须引入这个
import AdminProjects from '../views/AdminProjects.vue' // 引入新页面
import ProjectDetail from '../views/ProjectDetail.vue'
import MyProjects from '../views/MyProjects.vue'
import AdminResources from '../views/AdminResources.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      component: LoginView
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView
    },
    {
      path: '/declare',
      name: 'declare',
      component: ProjectDeclare
    },
    {
      path: '/expert-reviews',
      name: 'expert-reviews',
      component: ExpertReviews
    },
    {
      path: '/admin/projects',
      name: 'admin-projects',
      component: AdminProjects
    },
    {
      path: '/project/:id',
      name: 'project-detail',
      component: ProjectDetail
    },
    {
      path: '/my-projects',
      name: 'my-projects',
      component: MyProjects
    },
    {
      path: '/admin/resources',
      name: 'admin-resources',
      component: AdminResources
    }
  ]
})

export default router