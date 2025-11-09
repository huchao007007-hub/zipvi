<template>
  <div class="archive-viewer">
    <div class="container">
      <div class="header">
        <h1>ZIP 文件解压查看器</h1>
        <p class="subtitle">输入 ZIP 文件的 Base64 字符串或使用路由参数: /view-archive?contentBase64=xxx</p>
      </div>

      <div class="input-section">
        <div class="input-group">
          <textarea
            v-model="inputBase64"
            type="text"
            placeholder="请输入 ZIP 文件的 Base64 字符串（contentBase64 字段）"
            class="base64-input"
            rows="4"
            @keyup.ctrl.enter="loadArchive"
          ></textarea>
          <button @click="loadArchive" :disabled="loading" class="btn-load">
            {{ loading ? '加载中...' : '加载' }}
          </button>
        </div>
        
        <div class="upload-divider">
          <span class="divider-text">或</span>
        </div>
        
        <div class="upload-section">
          <div class="upload-area" 
               :class="{ dragging: isDragging }"
               @dragover.prevent="handleDragOver"
               @dragleave.prevent="isDragging = false"
               @drop.prevent="handleDrop"
               @click="triggerFileInput">
            <input
              ref="fileInput"
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              @change="handleFileSelect"
              class="file-input"
              style="display: none"
            />
            <div class="upload-content">
              <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              <p class="upload-text">
                {{ isDragging ? '松开鼠标上传文件' : '点击或拖拽 ZIP 文件到此处上传' }}
              </p>
              <button @click.stop="triggerFileInput" class="btn-upload" :disabled="loading || uploading">
                {{ uploading ? '上传中...' : '选择文件' }}
              </button>
            </div>
          </div>
          
          <div v-if="currentFile && !generatedBase64" class="upload-action-section">
            <button @click="generateBase64" class="btn-generate-url" :disabled="uploading || loading">
              {{ uploading ? '生成中...' : '生成 Base64 字符串' }}
            </button>
          </div>
          
          <div v-if="generatedBase64" class="uploaded-url-section">
            <div class="url-result">
              <label class="url-label">生成的 Base64 字符串:</label>
              <div class="url-display">
                <textarea
                  :value="generatedBase64"
                  readonly
                  class="base64-output"
                  ref="base64Input"
                  rows="6"
                ></textarea>
                <button @click="copyBase64" class="btn-copy">复制</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="error" class="error-message">
        <strong>错误:</strong> {{ error }}
      </div>

      <div v-if="fileList.length > 0" class="content-section">
        <FileList
          :files="fileList"
          :loading="downloadingAll"
          :downloading="downloadingFile"
          @download="handleDownload"
          @download-all="handleDownloadAll"
        />
      </div>

      <div v-if="loading" class="loading-overlay">
        <div class="loading-spinner"></div>
        <p>正在加载 ZIP 文件...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import FileList from '../components/FileList.vue'
import {
  loadZipFromBase64,
  loadZipFromFile,
  extractFile,
  downloadFile,
  downloadAllFiles,
  getFileList
} from '../utils/zipHandler'

const route = useRoute()
const inputBase64 = ref('')
const fileList = ref([])
const loading = ref(false)
const uploading = ref(false)
const downloadingAll = ref(false)
const downloadingFile = ref(null)
const error = ref(null)
const generatedBase64 = ref('')
const isDragging = ref(false)
const fileInput = ref(null)
const base64Input = ref(null)
let currentZip = null
let currentFile = null

// 从路由参数获取 contentBase64
onMounted(() => {
  const contentBase64 = route.query.contentBase64
  if (contentBase64) {
    inputBase64.value = contentBase64
    loadArchive()
  }
})

async function loadArchive() {
  const base64String = inputBase64.value.trim()
  if (!base64String) {
    error.value = '请输入 ZIP 文件的 Base64 字符串'
    return
  }

  loading.value = true
  error.value = null
  fileList.value = []
  currentZip = null

  try {
    currentZip = await loadZipFromBase64(base64String)
    fileList.value = getFileList(currentZip)
    
    if (fileList.value.length === 0) {
      error.value = 'ZIP 文件中没有找到任何文件'
    }
  } catch (err) {
    error.value = err.message || '加载 ZIP 文件失败，请检查 Base64 字符串是否正确'
    console.error('加载 ZIP 文件失败:', err)
  } finally {
    loading.value = false
  }
}

async function handleDownload(file) {
  if (!currentZip) return

  downloadingFile.value = file.path

  try {
    const blob = await extractFile(currentZip, file.path)
    // 获取文件名（处理路径中的目录分隔符）
    const fileName = file.path.split('/').pop() || file.name
    downloadFile(blob, fileName)
  } catch (err) {
    error.value = `下载文件失败: ${err.message}`
    console.error('下载文件失败:', err)
  } finally {
    downloadingFile.value = null
  }
}

async function handleDownloadAll() {
  if (!currentZip) return

  downloadingAll.value = true
  error.value = null

  try {
    // 从上传的文件中提取文件名
    let fileName = 'archive.zip'
    if (currentFile) {
      fileName = currentFile.name
    }
    await downloadAllFiles(currentZip, fileName)
  } catch (err) {
    error.value = `下载全部文件失败: ${err.message}`
    console.error('下载全部文件失败:', err)
  } finally {
    downloadingAll.value = false
  }
}

function triggerFileInput() {
  fileInput.value?.click()
}

async function handleFileSelect(event) {
  const file = event.target.files[0]
  if (file) {
    await processFile(file)
  }
}

async function handleDrop(event) {
  isDragging.value = false
  const file = event.dataTransfer.files[0]
  if (file) {
    await processFile(file)
  }
}

async function processFile(file) {
  // 验证文件类型
  if (!file.name.toLowerCase().endsWith('.zip') && 
      file.type !== 'application/zip' && 
      file.type !== 'application/x-zip-compressed') {
    error.value = '请选择 ZIP 格式的文件'
    return
  }

  currentFile = file
  loading.value = true
  error.value = null
  fileList.value = []
  generatedBase64.value = ''
  currentZip = null

  try {
    // 从本地文件加载 ZIP
    currentZip = await loadZipFromFile(file)
    fileList.value = getFileList(currentZip)
    
    if (fileList.value.length === 0) {
      error.value = 'ZIP 文件中没有找到任何文件'
    }
  } catch (err) {
    error.value = err.message || '加载 ZIP 文件失败'
    console.error('加载 ZIP 文件失败:', err)
  } finally {
    loading.value = false
  }
}

async function generateBase64() {
  if (!currentFile) {
    error.value = '请先选择一个 ZIP 文件'
    return
  }

  uploading.value = true
  error.value = null

  try {
    // 将文件转换为 Base64 字符串
    const base64 = await fileToBase64(currentFile)
    generatedBase64.value = base64
  } catch (err) {
    error.value = err.message || '生成 Base64 字符串失败'
    console.error('生成 Base64 字符串失败:', err)
  } finally {
    uploading.value = false
  }
}

/**
 * 将文件转换为 Base64 字符串
 * @param {File} file - 要转换的文件
 * @returns {Promise<string>} Base64 字符串
 */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      // reader.result 包含 data:application/zip;base64,xxxxx 格式
      // 只返回 base64 部分（去掉前缀）
      const base64String = reader.result.split(',')[1] || reader.result
      resolve(base64String)
    }
    reader.onerror = (error) => {
      reject(new Error('读取文件失败: ' + error.message))
    }
    reader.readAsDataURL(file)
  })
}

async function copyBase64() {
  if (generatedBase64.value) {
    try {
      await navigator.clipboard.writeText(generatedBase64.value)
      // 可以添加一个提示消息
      alert('Base64 字符串已复制到剪贴板')
    } catch (err) {
      // 降级方案：如果 Clipboard API 不可用，使用传统方法
      if (base64Input.value) {
        base64Input.value.select()
        try {
          document.execCommand('copy')
          alert('Base64 字符串已复制到剪贴板')
        } catch (e) {
          error.value = '复制失败，请手动复制 Base64 字符串'
        }
      }
    }
  }
}

function handleDragOver(event) {
  event.preventDefault()
  isDragging.value = true
}
</script>

<style scoped>
.archive-viewer {
  min-height: 100vh;
  padding: 20px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  text-align: center;
  margin-bottom: 30px;
  padding: 30px 0;
}

.header h1 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 10px;
}

.subtitle {
  color: #909399;
  font-size: 14px;
}

.input-section {
  margin-bottom: 20px;
}

.input-group {
  display: flex;
  gap: 10px;
  max-width: 800px;
  margin: 0 auto;
}

.base64-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.3s;
  font-family: 'Courier New', monospace;
  resize: vertical;
  min-height: 80px;
}

.base64-input:focus {
  outline: none;
  border-color: #409eff;
}

.btn-load {
  background: #409eff;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-load:hover:not(:disabled) {
  background: #66b1ff;
}

.btn-load:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.error-message {
  background: #fef0f0;
  border: 1px solid #fde2e2;
  color: #f56c6c;
  padding: 12px 16px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.content-section {
  margin-top: 30px;
}

.loading-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #909399;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.upload-divider {
  display: flex;
  align-items: center;
  margin: 20px 0;
  text-align: center;
}

.upload-divider::before,
.upload-divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid #dcdfe6;
}

.divider-text {
  padding: 0 15px;
  color: #909399;
  font-size: 14px;
}

.upload-section {
  max-width: 800px;
  margin: 0 auto;
}

.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  background: #fafafa;
  transition: all 0.3s;
  cursor: pointer;
}

.upload-area:hover {
  border-color: #409eff;
  background: #f0f9ff;
}

.upload-area.dragging {
  border-color: #409eff;
  background: #e6f7ff;
}

.upload-content {
  padding: 40px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.upload-icon {
  width: 48px;
  height: 48px;
  color: #909399;
  transition: color 0.3s;
}

.upload-area:hover .upload-icon {
  color: #409eff;
}

.upload-text {
  color: #606266;
  font-size: 14px;
  margin: 0;
}

.btn-upload {
  background: #409eff;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-upload:hover:not(:disabled) {
  background: #66b1ff;
}

.btn-upload:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.upload-action-section {
  margin-top: 15px;
  text-align: center;
}

.btn-generate-url {
  background: #67c23a;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-generate-url:hover:not(:disabled) {
  background: #85ce61;
}

.btn-generate-url:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.uploaded-url-section {
  margin-top: 20px;
  padding: 15px;
  background: #f0f9ff;
  border: 1px solid #b3d8ff;
  border-radius: 4px;
}

.url-result {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.url-label {
  color: #606266;
  font-size: 14px;
  font-weight: 500;
}

.url-display {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.base64-output {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 13px;
  background: white;
  color: #303133;
  font-family: 'Courier New', monospace;
  resize: vertical;
  min-height: 100px;
}

.base64-output:focus {
  outline: none;
  border-color: #409eff;
}

.btn-copy {
  background: #409eff;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.3s;
  white-space: nowrap;
  align-self: flex-start;
  margin-top: 0;
}

.btn-copy:hover {
  background: #66b1ff;
}
</style>


