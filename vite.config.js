import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        proxy: {
            '/api.php': {
                target: 'https://rack-o.mory-soft.com',
                changeOrigin: true,
                secure: false
            },
            '/api-actions.php': {
                target: 'https://rack-o.mory-soft.com',
                changeOrigin: true,
                secure: false
            }
        }
    }
})
