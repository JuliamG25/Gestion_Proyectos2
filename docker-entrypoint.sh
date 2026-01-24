#!/bin/sh
set -e

echo "🚀 Iniciando aplicación FESC..."

# Esperar a que MongoDB esté listo
echo "⏳ Esperando a que MongoDB esté disponible..."
max_attempts=30
attempt=0

# Usar netcat si está disponible (requiere root), sino usar sleep
if command -v nc >/dev/null 2>&1; then
  while [ $attempt -lt $max_attempts ]; do
    if nc -z mongodb 27017 2>/dev/null; then
      echo "✅ MongoDB está disponible"
      break
    fi
    attempt=$((attempt + 1))
    echo "   Intento $attempt/$max_attempts - MongoDB no está listo aún, esperando..."
    sleep 2
  done
else
  # Si netcat no está disponible, esperar un tiempo fijo
  echo "   Esperando 15 segundos para que MongoDB esté listo..."
  sleep 15
fi

if [ $attempt -eq $max_attempts ]; then
  echo "⚠️  Advertencia: No se pudo verificar conexión a MongoDB después de $max_attempts intentos"
fi

# Ejecutar seed si se solicita o si es la primera vez
if [ "$RUN_SEED" = "true" ] || [ "$1" = "seed" ]; then
  echo "🌱 Ejecutando seed de base de datos..."
  npm run seed || echo "⚠️  Advertencia: El seed falló o los datos ya existen"
fi

# Iniciar la aplicación
echo "🚀 Iniciando servidor Astro..."
# Asegurar que el servidor escuche en todas las interfaces
export HOST=${HOST:-0.0.0.0}
export PORT=${PORT:-4321}
# Usar el wrapper del servidor que sirve archivos estáticos
exec node dist/server-wrapper.js
