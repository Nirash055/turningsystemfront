<template>
  <div class="my-projects-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>我的项目列表</span>
          <el-button type="primary" @click="$router.push('/declare')">新建申报</el-button>
        </div>
      </template>

      <el-table :data="projects" border stripe style="width: 100%">
        <el-table-column prop="name" label="项目名称" min-width="180" />
        <el-table-column prop="domain" label="技术领域" width="120" />
        <el-table-column prop="created_at" label="申报时间" width="180">
          <template #default="scope">
            {{ new Date(scope.row.created_at).toLocaleDateString() }}
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="当前状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ statusMap[scope.row.status] || scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150">
          <template #default="scope">
            <!-- 核心入口：点击跳转到详情页 -->
            <el-button 
              type="primary" 
              size="small" 
              @click="goToDetail(scope.row.id)"
            >
              {{ scope.row.status === 'incubating' ? '进入工作台' : '查看详情' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="projects.length === 0" description="您还没有申报任何项目" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const projects = ref([])

const statusMap = {
  'reporting': '待初审',
  'pending_review': '待分配',
  'reviewing': '评审中',
  'incubating': '孵化中', // 重点关注这个状态
  'rejected': '已驳回',
  'finished': '已毕业'
}

const getStatusType = (status) => {
  if (status === 'incubating') return 'success'
  if (status === 'rejected') return 'danger'
  if (status === 'reviewing') return 'warning'
  return ''
}

const fetchMyProjects = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  // RLS 会自动过滤，只返回 owner_id = 当前用户的项目
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    ElMessage.error(error.message)
  } else {
    projects.value = data
  }
}

const goToDetail = (id) => {
  // 跳转到我们在上一步写的 ProjectDetail 页面
  router.push(`/project/${id}`)
}

onMounted(() => {
  fetchMyProjects()
})
</script>

<style scoped>
.my-projects-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
</style>