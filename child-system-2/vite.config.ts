import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'url'
import path from 'path'
import signUploadHandler from './api/sign-upload.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function localSignUploadPlugin() {
  return {
    name: 'local-sign-upload-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      if (env.SUPABASE_URL && !process.env.SUPABASE_URL) process.env.SUPABASE_URL = env.SUPABASE_URL
      if (env.VITE_SUPABASE_URL && !process.env.VITE_SUPABASE_URL) process.env.VITE_SUPABASE_URL = env.VITE_SUPABASE_URL
      if (env.SUPABASE_SECRET_KEY && !process.env.SUPABASE_SECRET_KEY) process.env.SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY

      server.middlewares.use('/api/sign-upload', (req, res) => {
        let raw = ''
        req.on('data', chunk => { raw += chunk })
        req.on('end', () => {
          try {
            req.body = raw ? JSON.parse(raw) : {}
          } catch {
            req.body = raw
          }
          Promise.resolve(signUploadHandler(req, res)).catch(err => {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err?.message || 'Internal error' }))
          })
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), localSignUploadPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5174,
    host: true,
  },
  preview: {
    port: 5174,
  },
})
