<template>
  <div class="resource-container">
    <div class="header">
      <h2>资源审批中心 (管理员)</h2>
      <el-button @click="$router.push('/dashboard')">返回驾驶舱</el-button>
    </div>

    <el-tabs type="border-card">
      
      <!-- 1. 算力审批 -->
      <el-tab-pane label="💻 算力券审批">
        <el-table :data="computeList" stripe>
          <el-table-column prop="project_name" label="所属项目" />
          <el-table-column prop="reason" label="申请用途" />
          <el-table-column prop="duration_hours" label="时长(h)" width="100" />
          <el-table-column prop="status" label="状态" width="100">
             <template #default="{row}">
               <el-tag :type="getTagType(row.status)">{{ row.status }}</el-tag>
             </template>
          </el-table-column>
          <el-table-column label="操作" width="200">
            <template #default="{row}">
              <div v-if="row.status === 'pending'">
                <el-button type="success" size="small" @click="handleAudit('computing_applications', row.id, 'approved')">批准</el-button>
                <el-button type="danger" size="small" @click="handleAudit('computing_applications', row.id, 'rejected')">驳回</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 2. 场地审批 -->
      <el-tab-pane label="🏢 场地审批">
        <el-table :data="spaceList" stripe>
          <el-table-column prop="project_name" label="所属项目" />
          <el-table-column prop="location_pref" label="意向园区" />
          <el-table-column prop="area_size" label="面积(㎡)" width="100" />
          <el-table-column prop="status" label="状态" width="100">
             <template #default="{row}">
               <el-tag :type="getTagType(row.status)">{{ row.status }}</el-tag>
             </template>
          </el-table-column>
          <el-table-column label="操作" width="200">
            <template #default="{row}">
              <div v-if="row.status === 'pending'">
                <el-button type="success" size="small" @click="handleAudit('space_applications', row.id, 'approved')">批准</el-button>
                <el-button type="danger" size="small" @click="handleAudit('space_applications', row.id, 'rejected')">驳回</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 3. 里程碑审核 -->
      <el-tab-pane label="🚩 里程碑认证">
        <el-table :data="milestoneList" stripe>
          <el-table-column prop="project_name" label="所属项目" />
          <el-table-column prop="description" label="节点描述" />
          <el-table-column prop="created_at" label="提交时间" width="180" />
          <el-table-column label="操作" width="200">
            <template #default="{row}">
              <div v-if="row.audit_status === 'pending'">
                <el-button type="success" size="small" @click="handleAudit('progress_reports', row.id, 'approved')">通过</el-button>
                <el-button type="danger" size="small" @click="handleAudit('progress_reports', row.id, 'rejected')">驳回</el-button>
              </div>
              <span v-else>{{ row.audit_status }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 4. 投融资审核 -->
      <el-tab-pane label="💰 投融资推送">
        <el-table :data="investList" stripe>
          <el-table-column prop="project_name" label="项目" />
          <el-table-column prop="amount_target" label="融资额(万)" width="120" />
          <el-table-column label="BP预览">
             <template #default="{row}">
               <el-link type="primary" :href="row.bp_file_url" target="_blank">查看</el-link>
             </template>
          </el-table-column>
          <el-table-column prop="status" label="当前阶段" />
          <el-table-column label="操作" width="250">
            <template #default="{row}">
              <!-- 简化流程：管理员直接推送 -->
              <el-button 
                v-if="row.status === 'pending_expert' || row.status === 'pending_admin'"
                type="primary" size="small" 
                @click="handleAudit('investment_applications', row.id, 'pushed', 'status')"
              >
                推送给投资人
              </el-button>
              <span v-if="row.status === 'pushed'" style="color:green">已推送</span>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

    </el-tabs>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { ElMessage } from 'element-plus'

const computeList = ref([])
const spaceList = ref([])
const milestoneList = ref([])
const investList = ref([])

const getTagType = (s) => s === 'approved' || s === 'pushed' ? 'success' : (s === 'pending' ? 'warning' : 'info')

// 统一数据加载函数
const loadAll = async () => {
  // 1. 算力
  const { data: comp } = await supabase.from('computing_applications').select('*, projects(name)').order('created_at', {ascending: false})
  computeList.value = comp?.map(i => ({...i, project_name: i.projects?.name})) || []

  // 2. 场地
  const { data: space } = await supabase.from('space_applications').select('*, projects(name)').order('created_at', {ascending: false})
  spaceList.value = space?.map(i => ({...i, project_name: i.projects?.name})) || []

  // 3. 里程碑 (只查 milestone 类型的)
  const { data: mile } = await supabase.from('progress_reports').select('*, projects(name)').eq('type', 'milestone').order('created_at', {ascending: false})
  milestoneList.value = mile?.map(i => ({...i, project_name: i.projects?.name})) || []

  // 4. 投资
  const { data: inv } = await supabase.from('investment_applications').select('*, projects(name)').order('created_at', {ascending: false})
  investList.value = inv?.map(i => ({...i, project_name: i.projects?.name})) || []
}

// 统一审批逻辑
// table: 表名, id: 记录ID, result: 结果(approved/rejected), field: 状态字段名(默认status)
const handleAudit = async (table, id, result, field = 'status') => {
  // 构造更新对象
  const updatePayload = {}
  updatePayload[field] = result
  if (field === 'audit_status') {
     // 如果是里程碑，可能叫 audit_status
     updatePayload['audit_status'] = result
  }

  // 场地/算力 如果通过，可以顺便生成一点假数据 (如分配的房间号)
  if (table === 'space_applications' && result === 'approved') {
    updatePayload['assigned_location'] = 'A座-301室'
  }
  if (table === 'computing_applications' && result === 'approved') {
    updatePayload['coupon_code'] = 'CP' + Math.floor(Math.random()*10000)
  }

  const { error } = await supabase.from(table).update(updatePayload).eq('id', id)
  
  if (!error) {
    ElMessage.success('操作成功')
    loadAll() // 刷新列表
  } else {
    ElMessage.error(error.message)
  }
}

onMounted(() => {
  loadAll()
})
</script>

<style scoped>
.resource-container { padding: 20px; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
</style>