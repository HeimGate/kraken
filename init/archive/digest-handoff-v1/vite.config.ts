import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { utf8DocumentsPlugin } from './scripts/document-server.mjs';

export default defineConfig({ plugins: [utf8DocumentsPlugin(), react()], server: { port: 5186, strictPort: true } });
