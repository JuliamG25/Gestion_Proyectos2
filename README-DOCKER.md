# 🐳 Dockerización del Proyecto FESC

Este proyecto está dockerizado y listo para ejecutarse con Docker Compose, incluyendo MongoDB y datos de seed automáticos.

## 📋 Requisitos Previos

- Docker Desktop o Docker Engine instalado
- Docker Compose (incluido en Docker Desktop)

## 🚀 Inicio Rápido

### 1. Clonar y configurar

```bash
# Clonar el repositorio
git clone <url-del-repositorio>
cd Gestion_Proyectos-1

# Copiar variables de entorno (opcional, tiene valores por defecto)
cp .env.example .env
```

### 2. Construir y ejecutar

```bash
# Construir y levantar los contenedores
docker-compose up -d

# Ver los logs
docker-compose logs -f app
```

La aplicación estará disponible en: `http://localhost:4321`

### 3. Ejecutar seed manualmente (opcional)

Si necesitas ejecutar el seed por separado:

```bash
docker-compose --profile seed-only run --rm seed
```

## 📝 Credenciales de Prueba

Después de ejecutar el seed, puedes usar estas credenciales:

- **👑 Administrador**: `carlos.rodriguez@fesc.edu.co` / `demo123`
- **👔 Líder**: `maria.garcia@fesc.edu.co` / `demo123`
- **👨‍💻 Desarrollador**: `juan.perez@fesc.edu.co` / `demo123`
- **👩‍💻 Desarrollador**: `ana.martinez@fesc.edu.co` / `demo123`

## 🛠️ Comandos Útiles

```bash
# Detener los contenedores
docker-compose down

# Detener y eliminar volúmenes (incluyendo datos de MongoDB)
docker-compose down -v

# Reconstruir las imágenes
docker-compose build --no-cache

# Ver logs de un servicio específico
docker-compose logs -f mongodb
docker-compose logs -f app

# Ejecutar comandos dentro del contenedor
docker-compose exec app sh

# Reiniciar un servicio
docker-compose restart app
```

## 🔧 Variables de Entorno

Puedes configurar las siguientes variables en un archivo `.env`:

```env
PORT=4321
MONGODB_URI=mongodb://mongodb:27017/fesc-proyectos
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
CORS_ORIGIN=http://localhost:4321
APP_URL=http://localhost:4321
```

## 📦 Estructura de Servicios

- **app**: Aplicación Astro (puerto 4321)
- **mongodb**: Base de datos MongoDB (puerto 27017)
- **seed**: Servicio para ejecutar seed manualmente (perfil: seed-only)

## 🚢 Despliegue en GitLab

El proyecto incluye un archivo `.gitlab-ci.yml` configurado para:

1. **Build**: Construir la imagen Docker
2. **Push**: Subir la imagen al registro de GitLab
3. **Deploy**: (Opcional) Configurar despliegue automático

### Configuración en GitLab

1. Ve a tu proyecto en GitLab
2. Configura las variables de CI/CD necesarias:
   - `CI_REGISTRY_USER`: Usuario del registro
   - `CI_REGISTRY_PASSWORD`: Token de acceso
3. El pipeline se ejecutará automáticamente en cada push a `main`, `master` o `develop`

## 🐛 Solución de Problemas

### MongoDB no se conecta

```bash
# Verificar que MongoDB esté corriendo
docker-compose ps

# Ver logs de MongoDB
docker-compose logs mongodb

# Reiniciar MongoDB
docker-compose restart mongodb
```

### El seed no se ejecuta

```bash
# Ejecutar seed manualmente
docker-compose --profile seed-only run --rm seed

# Ver logs del seed
docker-compose logs seed
```

### Puerto ya en uso

Si el puerto 4321 está ocupado, cambia el mapeo en `docker-compose.yml`:

```yaml
ports:
  - "3000:4321"  # Usar puerto 3000 en lugar de 4321
```

## 📚 Más Información

- [Documentación de Docker](https://docs.docker.com/)
- [Documentación de Docker Compose](https://docs.docker.com/compose/)
- [Documentación de Astro](https://docs.astro.build/)
