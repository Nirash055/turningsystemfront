<template>
  <div class="expert-container">
    <el-container>
      <el-header class="header">
        <div class="title">专家评审工作台</div>
        <el-button type="info" @click="handleLogout">退出登录</el-button>
      </el-header>
      
      <el-main>
        <el-card>
          <template #header>
            <div class="card-header">
              <span>待评审项目列表</span>
              <el-tag type="warning">待办: {{ reviews.length }}</el-tag>
            </div>
          </template>

          <el-table :data="reviews" stripe style="width: 100%">
            <el-table-column prop="project.name" label="项目名称" width="250" />
            <el-table-column prop="project.domain" label="技术领域" width="150" />
            <el-table-column prop="project.owner_name" label="申报人" width="120" />
            <el-table-column label="评审状态">
              <template #default="scope">
                <el-tag :type="scope.row.is_finished ? 'success' : 'danger'">
                  {{ scope.row.is_finished ? '已完成' : '未打分' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作">
              <template #default="scope">
                <el-button 
                  size="small" 
                  type="primary" 
                  @click="openReviewDialog(scope.row)"
                  :disabled="scope.row.is_finished"
                >
                  {{ scope.row.is_finished ? '查看详情' : '去打分' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 空状态提示 -->
          <el-empty v-if="reviews.length === 0" description="暂无分配给您的评审任务" />
        </el-card>

        <!-- 打分弹窗 -->
        <el-dialog v-model="dialogVisible" title="项目评审打分" width="600px">
          <el-form :model="currentReview" label-width="100px">
            <p><strong>项目：</strong>{{ currentProjectName }}</p>
            <el-divider />
            
            <el-form-item label="技术创新性">
              <el-rate v-model="form.score_tech" :max="100" show-score />
              <span class="tips">(0-100分，此处演示用星级模拟，建议换成Slider)</span>
              <!-- 演示用 Slider 更合适 -->
              <el-slider v-model="form.score_tech" show-input />
            </el-form-item>
            <el-form-item label="市场潜力">
              <el-slider v-model="form.score_market" show-input />
            </el-form-item>
            <el-form-item label="可行性">
              <el-slider v-model="form.score_feasibility" show-input />
            </el-form-item>
            <el-form-item label="团队能力">
              <el-slider v-model="form.score_team" show-input />
            </el-form-item>
            
            <el-form-item label="综合意见">
              <el-input v-model="form.comments" type="textarea" rows="4" placeholder="请输入评审意见..." />
            </el-form-item>
          </el-form>
          <template #footer>
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="submitReview">提交评审</el-button>
          </template>
        </el-dialog>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const reviews = ref([])
const dialogVisible = ref(false)
const currentProjectName = ref('')
const currentReviewId = ref(null)

const form = ref({
  score_tech: 80,
  score_market: 80,
  score_feasibility: 80,
  score_team: 80,
  comments: ''
})

// 1. 获取分配给当前专家的任务
const fetchReviews = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if(!user) return

  // 联表查询：查 reviews 表，同时把关联的 projects 表信息也抓出来
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      id,
      is_finished,
      project:projects (
        name,
        domain
      )
    `)
    .eq('expert_id', user.id) // 只查自己的

  if (error) console.error(error)
  else reviews.value = data
}

// 2. 打开打分弹窗
const openReviewDialog = (row) => {
  currentProjectName.value = row.project.name
  currentReviewId.value = row.id
  dialogVisible.value = true
}

// 3. 提交打分
const submitReview = async () => {
  const { error } = await supabase
    .from('reviews')
    .update({
      score_tech: form.value.score_tech,
      score_market: form.value.score_market,
      score_feasibility: form.value.score_feasibility,
      score_team: form.value.score_team,
      comments: form.value.comments,
      is_finished: true
    })
    .eq('id', currentReviewId.value)

  if (error) {
    ElMessage.error('提交失败')
  } else {
    ElMessage.success('评审完成')
    dialogVisible.value = false
    fetchReviews() // 刷新列表
  }
}

const handleLogout = async () => {
  await supabase.auth.signOut()
  router.push('/')
}

onMounted(() => {
  fetchReviews()
})
</script>

<style scoped>
.expert-container { background: #f0f2f5; min-height: 100vh; }
.header { background: #304156; color: white; display: flex; justify-content: space-between; align-items: center; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.tips { font-size: 12px; color: #999; margin-left: 10px; }
</style>