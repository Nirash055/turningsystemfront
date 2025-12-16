<template>
  <div class="detail-container">
    <div class="header">
      <el-button @click="$router.back()">返回</el-button>
      <div class="title-info">
        <h2>{{ project?.name }}</h2>
        <el-tag size="large" :type="getStatusType(project?.status)">{{ statusMap[project?.status] }}</el-tag>
      </div>
    </div>

    <el-tabs type="border-card" class="main-tabs">
      <!-- Tab 1: 基础信息 -->
      <el-tab-pane label="项目详情">
        <el-descriptions border :column="2">
          <el-descriptions-item label="项目ID">{{ project?.id }}</el-descriptions-item>
          <el-descriptions-item label="所属领域">{{ project?.domain }}</el-descriptions-item>
          <el-descriptions-item label="项目简介" :span="2">{{ project?.description }}</el-descriptions-item>
          <el-descriptions-item label="计划书">
            <el-link type="primary" :href="project?.plan_file_url" target="_blank">预览/下载</el-link>
          </el-descriptions-item>
        </el-descriptions>
      </el-tab-pane>

      <!-- Tab 2: 进度汇报 (严格对应 Module 5) -->
      <el-tab-pane label="进度汇报" v-if="isIncubating">
        <el-card shadow="never" class="report-box">
          <template #header>
            <span style="font-weight:bold">📝 提交新汇报</span>
          </template>
          
          <!-- 汇报类型切换 -->
          <el-radio-group v-model="reportType" style="margin-bottom: 20px">
            <el-radio-button label="routine">选项B: 常规进度汇报</el-radio-button>
            <el-radio-button label="milestone">选项A: 节点认证汇报 (需审批)</el-radio-button>
          </el-radio-group>

          <!-- 表单区域 -->
          <el-form label-width="100px">
            <!-- 仅节点认证显示：阶段选择 -->
            <el-form-item label="认证节点" v-if="reportType === 'milestone'">
              <el-select v-model="milestoneNode" placeholder="请选择当前达成的节点">
                <el-option label="小试阶段" value="小试阶段" />
                <el-option label="中试阶段" value="中试阶段" />
                <el-option label="产业化阶段" value="产业化阶段" />
              </el-select>
            </el-form-item>

            <el-form-item :label="reportType === 'milestone' ? '达成说明' : '进展描述'">
              <el-input 
                v-model="reportContent" 
                type="textarea" 
                :rows="3" 
                :placeholder="reportType === 'milestone' ? '请详细说明节点达成情况（300字）...' : '本周主要完成了什么工作...'" 
              />
            </el-form-item>

            <!-- 仅节点认证显示：证明材料 -->
            <el-form-item label="证明材料" v-if="reportType === 'milestone'">
               <input type="file" @change="handleProofUpload" />
               <span v-if="proofUrl" style="color:green; margin-left:10px">✅ 已上传</span>
               <div class="tips">支持实验报告PDF、测试数据Excel等</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="submitProgress">提交汇报</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 时间轴展示 -->
        <h3 style="margin-top:30px">📜 项目进度时间线</h3>
        <el-timeline style="margin-top: 20px">
          <el-timeline-item 
            v-for="(p, index) in progressList" 
            :key="index" 
            :timestamp="new Date(p.created_at).toLocaleDateString()" 
            :type="p.type === 'milestone' ? (p.audit_status === 'approved' ? 'success' : 'warning') : 'info'"
            :color="p.type === 'milestone' ? '' : '#909399'"
          >
            <el-card class="timeline-card">
              <div class="timeline-header">
                <!-- 标题显示 -->
                <h4 v-if="p.type === 'milestone'">
                  🚩 节点认证：{{ p.node_name }}
                </h4>
                <h4 v-else>📝 常规汇报</h4>

                <!-- 状态标签 -->
                <el-tag v-if="p.type === 'milestone'" :type="getAuditType(p.audit_status)">
                  {{ auditStatusMap[p.audit_status] }}
                </el-tag>
                <el-tag v-else type="info">已记录</el-tag>
              </div>
              
              <p>{{ p.description }}</p>
              
              <!-- 附件下载 -->
              <div v-if="p.files_url && p.files_url.length > 0" style="margin-top:10px">
                <el-link type="primary" :href="p.files_url[0]" target="_blank">📎 查看证明材料</el-link>
              </div>

              <!-- 审批意见 -->
              <div v-if="p.audit_feedback" class="feedback-box">
                <strong>管理员意见:</strong> {{ p.audit_feedback }}
              </div>
            </el-card>
          </el-timeline-item>
        </el-timeline>
      </el-tab-pane>

      <!-- Tab 3: 资源申请 -->
      <el-tab-pane label="资源申请 (算力/场地)" v-if="isIncubating">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-card>
              <template #header><span>💻 算力券申请</span></template>
              <el-form label-width="80px">
                <el-form-item label="用途"><el-input v-model="computeForm.reason" placeholder="如: 模型训练" /></el-form-item>
                <el-form-item label="时长"><el-input-number v-model="computeForm.duration" :min="1" /> 小时</el-form-item>
                <el-button type="primary" @click="applyCompute" style="width:100%">提交申请</el-button>
              </el-form>
              <el-divider />
              <div v-for="app in computeApps" :key="app.id" class="app-item">
                <span>{{ app.created_at.slice(5,10) }}申请 {{ app.duration_hours }}h</span>
                <el-tag size="small" :type="getAuditType(app.status)">{{ auditStatusMap[app.status] }}</el-tag>
              </div>
            </el-card>
          </el-col>
          <el-col :span="12">
            <el-card>
              <template #header><span>🏢 场地入驻申请</span></template>
              <el-form label-width="80px">
                <el-form-item label="意向园区">
                  <el-select v-model="spaceForm.location">
                    <el-option label="海淀科技园" value="海淀科技园" />
                    <el-option label="朝阳创新港" value="朝阳创新港" />
                  </el-select>
                </el-form-item>
                <el-form-item label="面积"><el-input-number v-model="spaceForm.area" :min="10" /> ㎡</el-form-item>
                <el-form-item label="免租期"><el-input-number v-model="spaceForm.months" :min="3" /> 个月</el-form-item>
                <el-button type="success" @click="applySpace" style="width:100%">提交申请</el-button>
              </el-form>
              <el-divider />
              <div v-for="app in spaceApps" :key="app.id" class="app-item">
                <span>{{ app.location_pref }} ({{ app.area_size }}㎡)</span>
                <el-tag size="small" :type="getAuditType(app.status)">{{ auditStatusMap[app.status] }}</el-tag>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-tab-pane>

      <!-- Tab 4: 投融资 (模块七) -->
      <el-tab-pane label="投融资管理" v-if="isIncubating">
        <el-card v-if="!investApp">
          <template #header><span>🚀 发起融资申请</span></template>
          <el-form label-width="120px">
            <el-form-item label="目标金额(万)">
              <el-input-number v-model="investForm.amount" :min="50" :step="10" />
            </el-form-item>
            <el-form-item label="出让股权(%)">
              <el-input-number v-model="investForm.equity" :min="1" :max="49" />
            </el-form-item>
            <el-form-item label="商业计划书">
               <input type="file" @change="handleBPUpload" />
               <span v-if="investForm.bp_url" style="color:green;margin-left:10px">✅ 已上传BP</span>
               <div class="tips">请上传PDF格式的商业计划书</div>
            </el-form-item>
            <el-button type="warning" @click="submitInvest" style="width: 200px">提交投资申请</el-button>
          </el-form>
        </el-card>

        <el-card v-else>
          <template #header>
            <div style="display:flex;justify-content:space-between">
              <span>融资状态</span>
              <el-tag type="warning" size="large">{{ investStatusMap[investApp.status] || investApp.status }}</el-tag>
            </div>
          </template>
          <el-steps :active="getInvestStep(investApp.status)" align-center>
            <el-step title="提交申请" />
            <el-step title="专家评审" />
            <el-step title="平台推送" />
            <el-step title="投资人对接" />
          </el-steps>
          <div style="margin-top: 20px; text-align: center; color: #666">
            <p>您的申请正在处理中，平台将为您对接投资机构。</p>
            <el-link type="primary" :href="investApp.bp_file_url" target="_blank">查看已上传BP</el-link>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { supabase } from '../lib/supabaseClient'
import { ElMessage } from 'element-plus'

const route = useRoute()
const projectId = route.params.id
const project = ref(null)

// 数据列表
const progressList = ref([])
const computeApps = ref([])
const spaceApps = ref([])
const investApp = ref(null)

// 表单数据
const reportType = ref('routine') // routine 或 milestone
const reportContent = ref('')
const milestoneNode = ref('')
const proofUrl = ref('')

const computeForm = ref({ reason: '', duration: 100 })
const spaceForm = ref({ location: '海淀科技园', area: 50, months: 6 })
const investForm = ref({ amount: 100, equity: 10, bp_url: '' })

// 字典映射
const statusMap = { 'reporting': '待初审', 'reviewing': '评审中', 'incubating': '孵化中', 'finished': '已毕业' }
const auditStatusMap = { 'pending': '审核中', 'approved': '已通过', 'rejected': '已驳回' }
const investStatusMap = { 'pending_expert': '待专家初评', 'pending_admin': '待平台复核', 'pushed': '已推送投资人', 'rejected': '已驳回' }

const isIncubating = computed(() => project.value?.status === 'incubating')
const getStatusType = (s) => s === 'incubating' ? 'success' : 'primary'
const getAuditType = (s) => s === 'approved' ? 'success' : (s === 'rejected' ? 'danger' : 'warning')
const getInvestStep = (s) => {
  if (s === 'pending_expert') return 1
  if (s === 'pending_admin') return 2
  if (s === 'pushed') return 4
  return 0
}

// 加载所有数据
const loadData = async () => {
  // 1. 项目
  const { data } = await supabase.from('projects').select('*').eq('id', projectId).single()
  project.value = data

  // 2. 进度
  const { data: prog } = await supabase.from('progress_reports').select('*').eq('project_id', projectId).order('created_at', { ascending: false })
  progressList.value = prog || []

  // 3. 资源申请等...
  const { data: comp } = await supabase.from('computing_applications').select('*').eq('project_id', projectId)
  computeApps.value = comp || []
  const { data: space } = await supabase.from('space_applications').select('*').eq('project_id', projectId)
  spaceApps.value = space || []
  const { data: inv } = await supabase.from('investment_applications').select('*').eq('project_id', projectId).single()
  investApp.value = inv 
}

// --- 提交逻辑区 ---

// 1. 提交进度汇报 (区分 常规/里程碑)
const handleProofUpload = async (e) => {
  const file = e.target.files[0]
  if(!file) return
  const fileExt = file.name.split('.').pop()
  const path = `proofs/${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`
  
  const { error } = await supabase.storage.from('documents').upload(path, file)
  if(error) ElMessage.error('上传失败')
  else {
    const { data } = supabase.storage.from('documents').getPublicUrl(path)
    proofUrl.value = data.publicUrl
    ElMessage.success('证明材料上传成功')
  }
}

const submitProgress = async () => {
  if(!reportContent.value) return ElMessage.warning('请输入描述内容')
  
  // 构造 payload
  const payload = {
    project_id: projectId,
    description: reportContent.value,
    type: reportType.value,
    // 如果是里程碑，状态为pending(待审)，否则直接recorded(已记录/通过)
    audit_status: reportType.value === 'milestone' ? 'pending' : 'approved' 
  }

  // 如果是里程碑，必须填节点名称和传附件
  if (reportType.value === 'milestone') {
    if (!milestoneNode.value) return ElMessage.warning('请选择认证节点')
    if (!proofUrl.value) return ElMessage.warning('请上传证明材料')
    
    payload.node_name = milestoneNode.value
    payload.files_url = [proofUrl.value] // 存为数组
  }

  const { error } = await supabase.from('progress_reports').insert(payload)
  
  if(!error) { 
    ElMessage.success('汇报提交成功')
    // 重置表单
    reportContent.value = ''
    proofUrl.value = ''
    milestoneNode.value = ''
    loadData() 
  } else {
    ElMessage.error(error.message)
  }
}

// 2. 算力/场地/投资逻辑保持不变...
const applyCompute = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  const { error } = await supabase.from('computing_applications').insert({
    id: `ALG${Date.now()}`, project_id: projectId, applicant_id: user.id,
    reason: computeForm.value.reason, duration_hours: computeForm.value.duration, status: 'pending'
  })
  if(!error) { ElMessage.success('算力申请已提交'); loadData() }
}
const applySpace = async () => {
  const { error } = await supabase.from('space_applications').insert({
    id: `VEN${Date.now()}`, project_id: projectId,
    location_pref: spaceForm.value.location, area_size: spaceForm.value.area, duration_months: spaceForm.value.months, status: 'pending'
  })
  if(!error) { ElMessage.success('场地申请已提交'); loadData() }
}
const handleBPUpload = async (e) => {
  const file = e.target.files[0]
  if(!file) return
  const ext = file.name.split('.').pop()
  const path = `bp/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
  const { error } = await supabase.storage.from('documents').upload(path, file)
  if(!error) {
     const { data } = supabase.storage.from('documents').getPublicUrl(path)
     investForm.value.bp_url = data.publicUrl
     ElMessage.success('BP上传成功')
  }
}
const submitInvest = async () => {
  if(!investForm.value.bp_url) return ElMessage.warning('请先上传BP')
  const { error } = await supabase.from('investment_applications').insert({
    id: `INV${Date.now()}`, project_id: projectId, amount_target: investForm.value.amount, equity_share: investForm.value.equity, bp_file_url: investForm.value.bp_url, status: 'pending_expert'
  })
  if(!error) { ElMessage.success('融资申请已提交'); loadData() }
}

onMounted(() => { if(projectId) loadData() })
</script>

<style scoped>
.detail-container { padding: 20px; }
.header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
.title-info { display: flex; align-items: center; gap: 15px; }
.report-box { background: #f8f9fa; border: 1px dashed #dcdfe6; margin-bottom: 20px; }
.tips { font-size: 12px; color: #909399; margin-top: 5px; }
.timeline-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.timeline-header h4 { margin: 0; font-weight: bold; }
.feedback-box { margin-top: 10px; background: #fff1f0; padding: 10px; border-radius: 4px; font-size: 12px; color: #f56c6c; }
.app-item { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; color: #606266; border-bottom: 1px dashed #eee; padding-bottom: 5px;}
</style>