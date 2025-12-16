<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <h2 class="title">图灵数智概念验证平台</h2>
      </template>
      
      <el-tabs v-model="activeTab">
        <!-- 登录板块 -->
        <el-tab-pane label="登录" name="login">
          <el-form :model="form" label-position="top">
            <el-form-item label="邮箱">
              <el-input v-model="form.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="密码">
              <el-input v-model="form.password" type="password" placeholder="请输入密码" />
            </el-form-item>
            <el-button type="primary" style="width: 100%" @click="handleLogin" :loading="loading">
              立即登录
            </el-button>
          </el-form>
        </el-tab-pane>
        
        <!-- 注册板块 -->
        <el-tab-pane label="注册" name="register">
          <el-form :model="form" label-position="top">
            <el-form-item label="真实姓名 (实名认证)">
              <el-input v-model="form.real_name" placeholder="请输入您的姓名" />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="form.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="设置密码">
              <el-input v-model="form.password" type="password" placeholder="建议6位以上" />
            </el-form-item>
            <el-button type="success" style="width: 100%" @click="handleRegister" :loading="loading">
              注册账号
            </el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabaseClient'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const activeTab = ref('login')
const loading = ref(false)
const form = ref({ email: '', password: '', real_name: '' })

// 登录逻辑 (包含角色跳转)
const handleLogin = async () => {
  loading.value = true
  const { data, error } = await supabase.auth.signInWithPassword({
    email: form.value.email,
    password: form.value.password
  })
  
  if (error) {
    ElMessage.error('登录失败: ' + error.message)
  } else {
    // 登录成功，开始检查角色
    const userId = data.user.id
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()

    ElMessage.success('登录成功')

    // 根据角色跳转不同页面
    if (profile && profile.role === 'admin') {
      router.push('/dashboard') // 管理员
    } else if (profile && profile.role === 'expert') {
      router.push('/expert-reviews') // 专家
    } else {
      router.push('/dashboard') // 普通申报人
    }
  }
  loading.value = false
}

// 注册逻辑
const handleRegister = async () => {
  if(!form.value.email || !form.value.password) return ElMessage.warning('请填写完整')
  
  loading.value = true
  const { data, error } = await supabase.auth.signUp({
    email: form.value.email,
    password: form.value.password,
    options: {
      data: {
        real_name: form.value.real_name, 
        role: 'applicant' 
      }
    }
  })
  if (error) {
    ElMessage.error(error.message)
  } else {
    ElMessage.success('注册成功！')
    activeTab.value = 'login'
  }
  loading.value = false
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #2d3a4b; 
  background-image: linear-gradient(135deg, #2d3a4b 0%, #1c2530 100%);
}
.login-card { width: 420px; border-radius: 8px; }
.title { text-align: center; color: #333; font-size: 20px; margin-bottom: 20px;}
</style>