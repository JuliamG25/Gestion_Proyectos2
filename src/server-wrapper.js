import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, existsSync, statSync } from 'fs';
import { createServer } from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = parseInt(process.env.PORT || '4321', 10);
const HOST = process.env.HOST || '0.0.0.0';
// El archivo se copia a dist/server-wrapper.js, así que __dirname es /app/dist
const CLIENT_DIR = join(__dirname, 'client');
const PUBLIC_DIR = join(__dirname, '../public');

// Importar el handler sin ejecutar el código de inicio del adapter
// Usamos import() dinámico para evitar que se ejecute el código de nivel superior
let astroHandler = null;

const loadAstroHandler = async () => {
  if (!astroHandler) {
    // Importar el módulo de forma dinámica usando file:// URL
    // El archivo está en dist/server-wrapper.js, entry.mjs está en dist/server/entry.mjs
    const entryPath = join(__dirname, 'server', 'entry.mjs');
    const fileUrl = `file://${entryPath}`;
    const astroModule = await import(fileUrl);
    astroHandler = astroModule.handler;
  }
  return astroHandler;
};

const getContentType = (ext) => {
  const types = {
    'css': 'text/css',
    'js': 'application/javascript',
    'json': 'application/json',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'svg': 'image/svg+xml',
    'gif': 'image/gif',
    'ico': 'image/x-icon',
    'woff': 'font/woff',
    'woff2': 'font/woff2',
    'ttf': 'font/ttf',
    'eot': 'application/vnd.ms-fontobject',
    'webp': 'image/webp',
  };
  return types[ext] || 'application/octet-stream';
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Servir archivos estáticos desde dist/client/_astro
    if (pathname.startsWith('/_astro/')) {
      const filePath = join(CLIENT_DIR, pathname);
      if (existsSync(filePath) && statSync(filePath).isFile()) {
        const content = readFileSync(filePath);
        const ext = pathname.split('.').pop();
        res.writeHead(200, { 
          'Content-Type': getContentType(ext),
          'Cache-Control': 'public, max-age=31536000, immutable'
        });
        res.end(content);
        return;
      }
    }

    // Servir archivos desde public (imágenes, etc.)
    if (!pathname.startsWith('/api/') && pathname !== '/') {
      const publicPath = join(PUBLIC_DIR, pathname);
      if (existsSync(publicPath) && statSync(publicPath).isFile()) {
        const content = readFileSync(publicPath);
        const ext = pathname.split('.').pop();
        res.writeHead(200, { 
          'Content-Type': getContentType(ext),
          'Cache-Control': 'public, max-age=3600'
        });
        res.end(content);
        return;
      }
    }

    // Pasar al handler de Astro
    const handler = await loadAstroHandler();
    await handler(req, res);
  } catch (error) {
    console.error('Error handling request:', error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`🚀 Servidor escuchando en http://${HOST}:${PORT}`);
});
