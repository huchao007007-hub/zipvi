<template>
  <div class="file-list">
    <div class="file-list-header">
      <h3>文件列表 ({{ files.length }})</h3>
      <button @click="$emit('download-all')" class="btn-download-all" :disabled="loading">
        {{ loading ? '下载中...' : '下载全部' }}
      </button>
    </div>
    
    <div class="table-container">
      <table class="file-table">
        <thead>
          <tr>
            <th style="width: 50px">#</th>
            <th>文件名</th>
            <th style="width: 120px">大小</th>
            <th style="width: 120px">压缩后</th>
            <th style="width: 150px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(file, index) in files" :key="file.path" class="file-row">
            <td>{{ index + 1 }}</td>
            <td class="file-name">
              <span class="file-icon">{{ getFileIcon(file.name) }}</span>
              {{ file.name }}
            </td>
            <td class="file-size">{{ formatFileSize(file.size) }}</td>
            <td class="file-size">{{ formatFileSize(file.compressedSize) }}</td>
            <td>
              <button 
                @click="$emit('download', file)" 
                class="btn-download"
                :disabled="downloading === file.path"
              >
                {{ downloading === file.path ? '下载中...' : '下载' }}
              </button>
            </td>
          </tr>
          <tr v-if="files.length === 0">
            <td colspan="5" class="empty-message">暂无文件</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
defineProps({
  files: {
    type: Array,
    required: true,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  downloading: {
    type: String,
    default: null
  }
})

defineEmits(['download', 'download-all'])

function getFileIcon(fileName) {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const iconMap = {
    'pdf': '📄',
    'doc': '📝', 'docx': '📝',
    'xls': '📊', 'xlsx': '📊',
    'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️',
    'zip': '📦', 'rar': '📦',
    'txt': '📄',
    'js': '💛', 'ts': '💙',
    'html': '🌐', 'css': '🎨',
    'mp4': '🎬', 'mp3': '🎵'
  }
  return iconMap[ext] || '📄'
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}
</script>

<style scoped>
.file-list {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid #f0f0f0;
}

.file-list-header h3 {
  font-size: 18px;
  color: #333;
  font-weight: 600;
}

.btn-download-all {
  background: #409eff;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-download-all:hover:not(:disabled) {
  background: #66b1ff;
}

.btn-download-all:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.table-container {
  overflow-x: auto;
}

.file-table {
  width: 100%;
  border-collapse: collapse;
}

.file-table thead {
  background: #f5f7fa;
}

.file-table th {
  padding: 12px;
  text-align: left;
  font-weight: 600;
  color: #606266;
  border-bottom: 2px solid #ebeef5;
}

.file-table td {
  padding: 12px;
  border-bottom: 1px solid #ebeef5;
}

.file-row:hover {
  background: #f5f7fa;
}

.file-name {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 400px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-icon {
  font-size: 18px;
}

.file-size {
  color: #909399;
  font-size: 13px;
}

.btn-download {
  background: #67c23a;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.3s;
}

.btn-download:hover:not(:disabled) {
  background: #85ce61;
}

.btn-download:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.empty-message {
  text-align: center;
  color: #909399;
  padding: 40px;
}
</style>


