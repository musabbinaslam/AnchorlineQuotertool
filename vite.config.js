import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: 'index.html',
                quote: 'quote.html'
            }
        }
    },
    server: {
        port: 5174,
        open: true
    }
});
