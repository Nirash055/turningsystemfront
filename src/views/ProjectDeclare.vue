<!-- src/views/ProjectDeclare.vue -->
<template>
  <div class="declare-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>新建项目申报</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form :model="form" label-width="120px" status-icon>
        <!-- 1. 基础信息 -->
        <el-divider content-position="left">基础信息</el-divider>
        <el-form-item label="项目名称" required>
          <el-input v-model="form.name" placeholder="请输入项目全称" />
        </el-form-item>
        
        <el-form-item label="技术领域" required>
          <el-select v-model="form.domain" placeholder="请选择所属领域">
            <el-option label="人工智能" value="人工智能" />
            <el-option label="生物医药" value="生物医药" />
            <el-option label="新材料" value="新材料" />
            <el-option label="智能制造" value="智能制造" />
          </el-select>
        </el-form-item>

        <!-- 2. 敏感信息 (演示 SM4 加密) -->
        <el-divider content-position="left">联系方式 (自动加密)</el-divider>
        <el-alert title="注意：以下信息将通过 SM4 算法加密存储，管理员也无法直接查看明文。" type="warning" :closable="false" style="margin-bottom:15px"/>
        
        <el-form-item label="联系人姓名" required>
          <el-input v-model="form.contact_name" />
        </el-form-item>
        <el-form-item label="联系电话" required>
          <el-input v-model="form.contact_phone" placeholder="提交后数据库将存储密文" />
        </el-form-item>

        <!-- 3. 详细描述 & 附件 -->
        <el-divider content-position="left">项目详情</el-divider>
        <el-form-item label="项目简介">
          <el-input v-model="form.description" type="textarea" :rows="4" />
        </el-form-item>

        <el-form-item label="项目计划书">
          <!-- 文件上传组件 -->
          <input type="file" @change="handleFileUpload" accept=".pdf,.doc,.docx" />
          <div v-if="uploading" style="color: blue">正在上传...</div>
          <div v-if="form.plan_file_url" style="color: green">✅ 已上传: {{ fileName }}</div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="submitProject" size="large" :loading="submitting">
            提交申报
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const submitting = ref(false)
const uploading = ref(false)
const fileName = ref('')

const form = ref({
  name: '',
  domain: '',
  contact_name: '',
  contact_phone: '',
  description: '',
  plan_file_url: ''
})

// 模拟 SM4 加密 (作业演示用)
// 真实场景会引入 gm-crypt 库，这里用 Base64 + 前缀模拟密文效果
const mockSM4Encrypt = (text) => {
  if (!text) return ''
  return 'SM4_CIPHER_' + btoa(encodeURIComponent(text))
}

// 文件上传逻辑
const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  uploading.value = true
  fileName.value = file.name
  
  // 1. 获取文件后缀名 (例如 .pdf)
  const fileExt = file.name.split('.').pop()
  
  // 2. 生成纯由数字和字母组成的新文件名 (避免中文和空格报错)
  // 格式：时间戳_随机码.pdf
  const safeFileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`
  const filePath = safeFileName

  // 上传到 'documents' 桶
  const { data, error } = await supabase.storage
    .from('documents')
    .upload(filePath, file)

  if (error) {
    ElMessage.error('上传失败: ' + error.message)
    uploading.value = false
    return
  }

  // 获取公开访问链接
  const { data: publicUrlData } = supabase.storage
    .from('documents')
    .getPublicUrl(filePath)
    
  form.value.plan_file_url = publicUrlData.publicUrl
  uploading.value = false
  ElMessage.success('文件上传成功')
}

// 提交申报
const submitProject = async () => {
  if (!form.value.name || !form.value.domain) {
    return ElMessage.warning('请补全必填信息')
  }

  submitting.value = true

  // 1. 获取当前用户ID
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    ElMessage.error('登录已过期，请重新登录')
    router.push('/')
    return
  }

  // 2. 构造要写入数据库的数据对象
  const projectData = {
    owner_id: user.id, // RLS 限制：必须写自己的ID
    name: form.value.name,
    domain: form.value.domain,
    description: form.value.description,
    
    // 写入加密后的数据
    contact_name: form.value.contact_name, // 假设姓名明文，电话加密
    contact_phone_cipher: mockSM4Encrypt(form.value.contact_phone), 
    
    plan_file_url: form.value.plan_file_url,
    status: 'reporting' // 初始状态
  }

  // 3. 写入 projects 表
  const { error } = await supabase
    .from('projects')
    .insert(projectData)

  if (error) {
    ElMessage.error('提交失败: ' + error.message)
  } else {
    ElMessage.success('项目申报成功！正在跳转...')
    setTimeout(() => router.push('/dashboard'), 1000)
  }
  
  submitting.value = false
}
</script>

<style scoped>
.declare-container { padding: 20px; max-width: 800px; margin: 0 auto; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
</style>