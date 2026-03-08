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
    },
    build: {
        chunkSizeWarningLimit: 1000,
        rollupOptions: {
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom', 'react-router-dom'],
                    firebase: ['firebase/app', 'firebase/auth', 'firebase/database'],
                    ui: ['framer-motion', 'lucide-react', 'clsx', 'tailwind-merge']
                }
            }
        }
    }
})
