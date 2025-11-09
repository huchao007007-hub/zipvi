import http from 'http'
import https from 'https'

export function zipProxyPlugin() {
  return {
    name: 'zip-proxy',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost')
        const targetUrl = url.searchParams.get('url')
        
        if (!targetUrl) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('缺少 url 参数')
          return
        }

        try {
          const target = new URL(targetUrl)
          const httpModule = target.protocol === 'https:' ? https : http
          
          // 设置请求选项
          const options = {
            hostname: target.hostname,
            port: target.port || (target.protocol === 'https:' ? 443 : 80),
            path: target.pathname + target.search,
            method: req.method || 'GET',
            headers: {
              host: target.host,
              'user-agent': req.headers['user-agent'] || 'ZIP-Viewer/1.0',
              accept: req.headers['accept'] || '*/*'
            }
          }

          // 复制其他有用的请求头（排除一些不应该转发的）
          const skipHeaders = ['host', 'connection', 'content-length', 'transfer-encoding']
          Object.keys(req.headers).forEach(key => {
            const lowerKey = key.toLowerCase()
            if (!skipHeaders.includes(lowerKey)) {
              options.headers[key] = req.headers[key]
            }
          })
          
          // 发送代理请求
          const proxyReq = httpModule.request(options, (proxyRes) => {
            // 设置响应头
            res.statusCode = proxyRes.statusCode
            Object.keys(proxyRes.headers).forEach(key => {
              // 跳过某些响应头
              if (!['content-encoding', 'transfer-encoding', 'connection'].includes(key.toLowerCase())) {
                res.setHeader(key, proxyRes.headers[key])
              }
            })
            
            // 设置 CORS 头，允许跨域访问
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
            
            // 流式传输响应
            proxyRes.pipe(res)
          })

          proxyReq.on('error', (err) => {
            if (!res.headersSent) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'text/plain; charset=utf-8')
              res.end(`代理错误: ${err.message}`)
            }
          })

          // 处理请求体（如果有）
          if (req.method === 'POST' || req.method === 'PUT') {
            req.pipe(proxyReq)
          } else {
            proxyReq.end()
          }

        } catch (error) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end(`无效的 URL: ${error.message}`)
        }
      })
    }
  }
}

