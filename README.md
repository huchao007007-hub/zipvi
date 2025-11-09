# ZIP 解压查看器

一个基于 Vue3 的 ZIP 文件解压查看器，支持通过 URL 加载 ZIP 文件，查看文件列表，并支持单个文件或全部文件下载。

## 功能特性

- 📦 支持 ZIP 格式文件
- 🔍 查看 ZIP 文件内容列表
- 📥 单个文件下载
- 📦 全部文件下载（重新打包）
- 🌐 通过路由参数传递文件 URL

## 使用方法

### 安装依赖

```bash
npm install
```

### 开发运行

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

## 路由参数

其他页面可以通过以下方式调用：

```
/view-archive?fileUrl=https://example.com/archive.zip
```

或在页面中输入 ZIP 文件的 URL 地址。

## 技术栈

- Vue 3 (Composition API)
- Vue Router 4
- Vite
- JSZip

## 注意事项

1. **CORS 跨域问题**：如果 ZIP 文件来自不同域名且服务器不支持 CORS，应用会自动尝试通过开发服务器的代理功能加载文件。代理功能仅在开发模式下可用（`npm run dev`）。
2. **生产环境**：在生产环境中，如果遇到 CORS 问题，需要：
   - 确保 ZIP 文件服务器允许跨域访问（设置 CORS 头）
   - 或者使用支持代理的后端服务器
3. 大文件可能导致内存占用较高
4. 目前仅支持 ZIP 格式，不支持 RAR 和 7Z


