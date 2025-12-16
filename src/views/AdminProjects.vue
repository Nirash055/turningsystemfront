<template>
  <div class="admin-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>项目全流程管理 (管理员)</span>
          <el-button @click="$router.push('/dashboard')">返回驾驶舱</el-button>
        </div>
      </template>

      <el-table :data="projects" border stripe>
        <el-table-column prop="name" label="项目名称" min-width="150" />
        <el-table-column prop="owner_name" label="申报人" width="100" />
        
        <!-- 评审进度列 -->
        <el-table-column label="评审进度" width="140">
          <template #default="scope">
            <el-progress 
              :percentage="scope.row.review_progress" 
              :status="scope.row.review_progress === 100 ? 'success' : ''"
            />
            <span style="font-size: 12px">{{ scope.row.finished_reviews }}/{{ scope.row.total_reviews }} 位专家</span>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="当前状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ statusMap[scope.row.status] || scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="管理操作" width="280">
          <template #default="scope">
            <!-- 阶段 1: 分配专家 -->
            <el-button 
              v-if="scope.row.status === 'reporting' || scope.row.status === 'pending_review'"
              type="primary" size="small" 
              @click="openAssignDialog(scope.row)"
            >分配专家</el-button>

            <!-- 阶段 2: 评审完成，决定是否入库 -->
            <el-button 
              v-if="scope.row.status === 'reviewing' && scope.row.review_progress === 100"
              type="success" size="small" 
              @click="handleStatusChange(scope.row, 'incubating')"
            >批准入库</el-button>
            
            <el-button 
              v-if="scope.row.status === 'reviewing'"
              type="danger" size="small" 
              @click="handleStatusChange(scope.row, 'rejected')"
            >驳回</el-button>

            <!-- 阶段 3: 查看资源申请 (演示用) -->
            <el-tag v-if="scope.row.status === 'incubating'" type="warning">孵化中</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 分配弹窗 (保持不变) -->
    <el-dialog v-model="dialogVisible" title="选择评审专家" width="500px">
      <el-checkbox-group v-model="selectedExperts">
        <el-checkbox v-for="expert in expertList" :key="expert.id" :label="expert.id" border style="margin-bottom:10px;width:100%">
          {{ expert.real_name }}
        </el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAssign" :loading="assigning">确认分配</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { ElMessage, ElMessageBox } from 'element-plus'

const projects = ref([])
const expertList = ref([])
const dialogVisible = ref(false)
const currentProject = ref(null)
const selectedExperts = ref([])
const assigning = ref(false)

const statusMap = { 'reporting': '待初审', 'pending_review': '待分配', 'reviewing': '评审中', 'incubating': '已入库', 'rejected': '已驳回', 'finished': '已毕业' }
const getStatusType = (s) => s === 'incubating' ? 'success' : (s === 'rejected' ? 'danger' : 'primary')

// 获取项目并计算评审进度
const fetchProjects = async () => {
  // 1. 查项目
  const { data: projData, error } = await supabase
    .from('projects')
    .select('*, profiles:owner_id(real_name)')
    .order('created_at', { ascending: false })

  if (error) return ElMessage.error(error.message)

  // 2. 查评审详情 (为了计算进度)
  const { data: reviewData } = await supabase.from('reviews').select('project_id, is_finished')

  // 3. 数据组装
  projects.value = projData.map(p => {
    const pReviews = reviewData.filter(r => r.project_id === p.id)
    const total = pReviews.length
    const finished = pReviews.filter(r => r.is_finished).length
    return {
      ...p,
      owner_name: p.profiles?.real_name || '未知',
      total_reviews: total,
      finished_reviews: finished,
      review_progress: total > 0 ? Math.round((finished / total) * 100) : 0
    }
  })
}

const fetchExperts = async () => {
  const { data } = await supabase.from('profiles').select('id, real_name').eq('role', 'expert')
  expertList.value = data || []
}

const openAssignDialog = (row) => { currentProject.value = row; selectedExperts.value = []; dialogVisible.value = true }

const confirmAssign = async () => {
  if (selectedExperts.value.length === 0) return ElMessage.warning('请选择专家')
  assigning.value = true
  const { error } = await supabase.rpc('assign_experts', { target_project_id: currentProject.value.id, expert_ids: selectedExperts.value })
  if (!error) { ElMessage.success('分配成功'); dialogVisible.value = false; fetchProjects() }
  else ElMessage.error(error.message)
  assigning.value = false
}

// 变更状态 (批准入库/驳回)
const handleStatusChange = async (row, newStatus) => {
  await ElMessageBox.confirm(`确定要将项目状态变更为【${statusMap[newStatus]}】吗?`)
  const { error } = await supabase.from('projects').update({ status: newStatus }).eq('id', row.id)
  if (!error) { ElMessage.success('状态更新成功'); fetchProjects() }
}

onMounted(() => { fetchProjects(); fetchExperts() })
</script>

<style scoped>
.admin-container { padding: 20px; }
</style>