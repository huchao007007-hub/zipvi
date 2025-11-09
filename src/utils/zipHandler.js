import JSZip from 'jszip'

/**
 * 从 URL 加载 ZIP 文件
 * @param {string} url - ZIP 文件的 URL
 * @returns {Promise<JSZip>} JSZip 实例
 */
export async function loadZipFromUrl(url) {
  // 首先尝试直接请求
  try {
    const response = await fetch(url)
    if (!response.ok) {
      // 如果状态码不是成功，检查是否需要使用代理
      if (response.status === 403 || response.status === 0) {
        return await loadZipFromUrlViaProxy(url)
      }
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const blob = await response.blob()
    const zip = await JSZip.loadAsync(blob)
    return zip
  } catch (error) {
    // 如果是 CORS 错误或网络错误，尝试使用代理
    if (
      error.message.includes('CORS') ||
      error.message.includes('Failed to fetch') ||
      error.name === 'TypeError' ||
      error.message.includes('network')
    ) {
      console.warn('直接请求失败，尝试使用代理:', error.message)
      return await loadZipFromUrlViaProxy(url)
    }
    throw error
  }
}

/**
 * 通过代理从 URL 加载 ZIP 文件
 * @param {string} url - ZIP 文件的 URL
 * @returns {Promise<JSZip>} JSZip 实例
 */
async function loadZipFromUrlViaProxy(url) {
  try {
    // 使用开发服务器的代理端点
    const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}`
    const response = await fetch(proxyUrl)
    
    if (!response.ok) {
      throw new Error(`代理请求失败! status: ${response.status}`)
    }
    
    const blob = await response.blob()
    const zip = await JSZip.loadAsync(blob)
    return zip
  } catch (error) {
    throw new Error(
      `无法加载 ZIP 文件。原因: ${error.message}。` +
      `如果遇到 CORS 错误，请确保 ZIP 文件服务器允许跨域访问，或使用支持代理的服务器。`
    )
  }
}

/**
 * 提取单个文件
 * @param {JSZip} zip - JSZip 实例
 * @param {string} filePath - 文件路径
 * @returns {Promise<Blob>} 文件 Blob 对象
 */
export async function extractFile(zip, filePath) {
  const file = zip.file(filePath)
  if (!file) {
    throw new Error(`文件不存在: ${filePath}`)
  }
  return await file.async('blob')
}

/**
 * 下载文件
 * @param {Blob} blob - 文件 Blob 对象
 * @param {string} filename - 文件名
 */
export function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * 下载所有文件（打包为新的 ZIP）
 * @param {JSZip} zip - JSZip 实例
 * @param {string} originalName - 原始 ZIP 文件名（用于生成下载文件名）
 */
export async function downloadAllFiles(zip, originalName = 'archive') {
  try {
    const blob = await zip.generateAsync({ type: 'blob' })
    const baseName = originalName.replace(/\.zip$/i, '') || 'extracted'
    downloadFile(blob, `${baseName}_extracted.zip`)
  } catch (error) {
    throw new Error(`下载失败: ${error.message}`)
  }
}

/**
 * 从本地 File 对象加载 ZIP 文件
 * @param {File} file - 本地文件对象
 * @returns {Promise<JSZip>} JSZip 实例
 */
export async function loadZipFromFile(file) {
  try {
    if (!file) {
      throw new Error('文件对象不能为空')
    }
    
    // 验证文件类型
    if (!file.name.toLowerCase().endsWith('.zip') && file.type !== 'application/zip' && file.type !== 'application/x-zip-compressed') {
      throw new Error('文件必须是 ZIP 格式')
    }
    
    const zip = await JSZip.loadAsync(file)
    return zip
  } catch (error) {
    if (error.message.includes('不是 ZIP 格式')) {
      throw error
    }
    throw new Error(`加载 ZIP 文件失败: ${error.message}`)
  }
}

/**
 * 从 Base64 字符串加载 ZIP 文件
 * @param {string} base64String - ZIP 文件的 Base64 编码字符串
 * @returns {Promise<JSZip>} JSZip 实例
 */
export async function loadZipFromBase64(base64String) {
  try {
    if (!base64String) {
      throw new Error('Base64 字符串不能为空')
    }
    
    // 移除可能的数据 URL 前缀（如 "data:application/zip;base64,"）
    let base64Data = base64String.trim()
    if (base64Data.includes(',')) {
      base64Data = base64Data.split(',')[1]
    }
    
    // 将 Base64 字符串转换为二进制字符串
    const binaryString = atob(base64Data)
    
    // 将二进制字符串转换为 Uint8Array
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    
    // 从 Uint8Array 加载 ZIP
    const zip = await JSZip.loadAsync(bytes)
    return zip
  } catch (error) {
    if (error.message.includes('Corrupted zip')) {
      throw new Error('Base64 字符串不是有效的 ZIP 文件格式')
    }
    throw new Error(`从 Base64 加载 ZIP 文件失败: ${error.message}`)
  }
}

/**
 * 上传文件到服务器并获取在线 URL
 * @param {File} file - 要上传的文件
 * @param {string} uploadApiUrl - 上传 API 地址（可选，默认使用配置的地址）
 * @returns {Promise<string>} 在线 URL 地址
 */
export async function uploadFileAndGetUrl(file, uploadApiUrl = null) {
  try {
    if (!file) {
      throw new Error('文件不能为空')
    }
    
    // 默认上传 API 地址（用户可以根据自己的后端配置修改）
    const apiUrl = uploadApiUrl || import.meta.env.VITE_UPLOAD_API_URL || '/api/upload'
    
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      body: formData
    })
    
    if (!response.ok) {
      throw new Error(`上传失败: HTTP ${response.status}`)
    }
    
    const data = await response.json()
    
    // 假设后端返回格式: { url: "https://example.com/file.zip" }
    // 用户可以根据实际后端响应格式调整
    if (!data.url) {
      throw new Error('服务器未返回文件 URL')
    }
    
    return data.url
  } catch (error) {
    throw new Error(`上传文件失败: ${error.message}`)
  }
}

/**
 * 从 Blob 对象创建临时 URL（用于本地文件预览）
 * @param {Blob|File} blob - Blob 或 File 对象
 * @returns {string} Blob URL
 */
export function createBlobUrl(blob) {
  return URL.createObjectURL(blob)
}

/**
 * 获取文件信息列表
 * @param {JSZip} zip - JSZip 实例
 * @returns {Array} 文件信息数组
 */
export function getFileList(zip) {
  const files = []
  
  zip.forEach((relativePath, file) => {
    // 跳过目录
    if (file.dir) return
    
    files.push({
      name: relativePath,
      path: relativePath,
      size: file._data?.uncompressedSize || 0,
      compressedSize: file._data?.compressedSize || 0,
      lastModified: file.date || new Date()
    })
  })
  
  // 按路径排序
  files.sort((a, b) => a.path.localeCompare(b.path))
  
  return files
}


