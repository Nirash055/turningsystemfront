// 文件路径: src/lib/supabaseClient.js
import { createClient } from '@supabase/supabase-js'

// ⚠️ 请去 Supabase 后台 -> Project Settings -> API
const supabaseUrl = 'https://ubpdkkgfptlgdikvqeia.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVicGRra2dmcHRsZ2Rpa3ZxZWlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNzM1NjIsImV4cCI6MjA4MDg0OTU2Mn0.Ike1ibvJKMKDfu93DEOqkU4yxlh-kGZkSknnLwhoEE0'

export const supabase = createClient(supabaseUrl, supabaseKey)