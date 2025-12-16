<template>
  <div class="dashboard-container">
    <el-container>
      <!-- 侧边栏 -->
      <el-aside width="220px" class="aside">
        <div class="logo">图灵平台</div>
        
        <el-menu 
          default-active="1" 
          class="el-menu-vertical" 
          background-color="#304156" 
          text-color="#bfcbd9"
          active-text-color="#409EFF"
        >
          <!-- 1. 驾驶舱 (所有人可见) -->
          <el-menu-item index="1" @click="$router.push('/dashboard')">
            <el-icon><DataBoard /></el-icon>
            <span>驾驶舱 (首页)</span>
          </el-menu-item>

          <!-- 2. 新建申报 (仅申报人 & 管理员可见) -->
          <el-menu-item index="2" v-if="['applicant', 'admin'].includes(userRole)" @click="$router.push('/declare')">
            <el-icon><DocumentAdd /></el-icon>
            <span>新建项目申报</span>
          </el-menu-item>

          <!-- 3. 我的项目列表 (仅申报人 & 管理员可见) -->
          <el-menu-item index="3" v-if="['applicant', 'admin'].includes(userRole)" @click="$router.push('/my-projects')">
            <el-icon><List /></el-icon>
            <span>我的项目列表</span>
          </el-menu-item>

          <!-- 4. 专家评审 (仅专家 & 管理员可见) -->
          <el-menu-item index="4" v-if="['expert', 'admin'].includes(userRole)" @click="$router.push('/expert-reviews')">
            <el-icon><User /></el-icon>
            <span>专家评审任务</span>
          </el-menu-item>

          <!-- 5. 项目分派 (仅管理员可见) -->
          <el-menu-item index="5" v-if="userRole === 'admin'" @click="$router.push('/admin/projects')">
            <el-icon><Setting /></el-icon>
            <span>项目分派 (Admin)</span>
          </el-menu-item>

          <!-- 6. 资源审批 (仅管理员可见) - 本次新增 -->
          <el-menu-item index="6" v-if="userRole === 'admin'" @click="$router.push('/admin/resources')">
            <el-icon><Stamp /></el-icon>
            <span>资源审批中心</span>
          </el-menu-item>
        </el-menu>
      </el-aside>
      
      <!-- 主内容区 -->
      <el-main>
        <div class="header">
          <div class="title-area">
            <h2>管理驾驶舱</h2>
            <el-tag v-if="userRole" size="large" effect="dark">
              当前身份: {{ roleNameMap[userRole] || userRole }}
            </el-tag>
          </div>
          <el-button type="danger" plain size="small" @click="handleLogout">退出登录</el-button>
        </div>
        
        <!-- 统计卡片 -->
        <el-row :gutter="20" class="stat-row">
          <el-col :span="8">
            <el-card shadow="hover" class="stat-card card-blue">
              <template #header>
                <div class="card-header">
                  <span>项目申报总数</span>
                  <el-icon><Document /></el-icon>
                </div>
              </template>
              <div class="num">{{ stats.total_projects || 0 }}</div>
            </el-card>
          </el-col>
          <el-col :span="8">
            <el-card shadow="hover" class="stat-card card-green">
              <template #header>
                <div class="card-header">
                  <span>孵化中项目</span>
                  <el-icon><Trophy /></el-icon>
                </div>
              </template>
              <div class="num">{{ stats.incubating_projects || 0 }}</div>
            </el-card>
          </el-col>
          <el-col :span="8">
            <el-card shadow="hover" class="stat-card card-purple">
              <template #header>
                <div class="card-header">
                  <span>入驻专家</span>
                  <el-icon><Avatar /></el-icon>
                </div>
              </template>
              <div class="num">{{ stats.total_experts || 0 }}</div>
            </el-card>
          </el-col>
        </el-row>
        
        <!-- 图表区域 -->
        <el-card class="chart-card" shadow="never">
           <template #header>
             <span>技术领域分布热力图</span>
           </template>
           <div id="mainChart" style="width: 100%; height: 400px;"></div>
        </el-card>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabaseClient'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
// 引入图标 (包含了 Stamp)
import { 
  DataBoard, 
  DocumentAdd, 
  User, 
  Setting, 
  Document, 
  Trophy, 
  Avatar,
  List,
  Stamp 
} from '@element-plus/icons-vue'

const router = useRouter()
const stats = ref({})
const userRole = ref('') // 存储当前角色

const roleNameMap = {
  'applicant': '申报人',
  'expert': '评审专家',
  'admin': '系统管理员'
}

// 获取数据 & 用户信息
const fetchDashboardData = async () => {
  // 1. 查统计数据
  const { data, error } = await supabase
    .from('view_dashboard_stats')
    .select('*')
    .single()

  if (data) {
    stats.value = data
    // 稍微延迟一点初始化图表，确保 DOM 渲染完成
    setTimeout(() => initChart(data.domain_distribution_json), 100)
  }

  // 2. 查当前登录用户的角色
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
      
    if (profile) {
      userRole.value = profile.role
    }
  }
}

// 初始化 ECharts
const initChart = (domainData) => {
  const chartDom = document.getElementById('mainChart')
  if (!chartDom || !domainData) return
  
  // 销毁旧实例防止内存泄漏
  if (echarts.getInstanceByDom(chartDom)) {
    echarts.dispose(chartDom)
  }
  
  const myChart = echarts.init(chartDom)
  
  // 数据格式转换
  const categories = domainData.map(item => item.domain)
  const values = domainData.map(item => item.value)

  myChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { 
      type: 'category', 
      data: categories,
      axisLabel: { interval: 0, rotate: 30 } // 防止文字重叠
    },
    yAxis: { type: 'value' },
    series: [{
      name: '项目数量',
      type: 'bar',
      data: values,
      barWidth: '40%',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#83bff6' },
          { offset: 0.5, color: '#188df0' },
          { offset: 1, color: '#188df0' }
        ])
      }
    }]
  })
  
  // 监听窗口大小变化，自适应图表
  window.addEventListener('resize', () => myChart.resize())
}

// 退出登录
const handleLogout = async () => {
  await supabase.auth.signOut()
  ElMessage.success('已退出登录')
  router.push('/')
}

onMounted(() => {
  fetchDashboardData()
})
</script>

<style scoped>
.dashboard-container { height: 100vh; display: flex; }
.aside { background-color: #304156; color: white; height: 100vh; display: flex; flex-direction: column; }
.logo { height: 60px; line-height: 60px; text-align: center; font-weight: bold; font-size: 20px; background: #2b2f3a; color: #fff; }
.el-menu-vertical { border-right: none; flex: 1; }

.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #e6e6e6; padding-bottom: 15px; }
.title-area { display: flex; align-items: center; gap: 15px; }
.title-area h2 { margin: 0; color: #303133; }

.stat-row { margin-bottom: 20px; }
.stat-card { border: none; }
.card-header { display: flex; justify-content: space-between; align-items: center; color: #606266; }
.num { font-size: 36px; font-weight: bold; margin-top: 10px; }

/* 颜色主题 */
.card-blue .num { color: #409EFF; }
.card-green .num { color: #67C23A; }
.card-purple .num { color: #a855f7; }

.chart-card { margin-top: 20px; }
</style>