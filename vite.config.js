import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            '/api.php': {
                target: 'http://localhost', // Change this to your local PHP server address
                changeOrigin: true,
            },
            '/api-actions.php': {
                target: 'http://localhost',
                changeOrigin: true,
            }
        }
    }
})
