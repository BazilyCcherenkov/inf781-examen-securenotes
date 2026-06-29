# Guía de Ejecución — SecureNotes API

## Requisitos

- Node.js 20 LTS+
- PostgreSQL 14+
- npm 10+

## Instalación

```bash
# 1. Clonar e instalar dependencias
cd inf781-examen-securenotes
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con los valores correctos

# 3. Crear base de datos y usuario PostgreSQL
sudo -u postgres psql -c "CREATE USER securenotes_user WITH PASSWORD 'SecureNotes2024!';"
sudo -u postgres psql -c "CREATE DATABASE securenotes_db OWNER securenotes_user;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE securenotes_db TO securenotes_user;"

# 4. Iniciar servidor
npm run start:dev
```

## Variables de Entorno (.env)

| Variable | Descripción | Valor por defecto |
|---|---|---|
| DB_HOST | Host de PostgreSQL | localhost |
| DB_PORT | Puerto de PostgreSQL | 5432 |
| DB_USERNAME | Usuario BD | securenotes_user |
| DB_PASSWORD | Contraseña BD | SecureNotes2024! |
| DB_DATABASE | Nombre BD | securenotes_db |
| JWT_ACCESS_SECRET | Secreto access token | (requerido) |
| JWT_REFRESH_SECRET | Secreto refresh token | (requerido) |
| JWT_ACCESS_EXPIRATION | Duración access token | 15m |
| JWT_REFRESH_EXPIRATION | Duración refresh token | 7d |
| APP_PORT | Puerto del servidor | 3000 |
| NODE_ENV | Entorno | development |

## Endpoints

### Autenticación
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| POST | /auth/register | Registrar usuario | No |
| POST | /auth/login | Iniciar sesión | No |
| POST | /auth/refresh | Renovar access token | Refresh |
| GET | /auth/me | Datos del usuario | Access |
| POST | /auth/logout | Cerrar sesión | Refresh |
| GET | /auth/sessions | Listar sesiones activas | Access |

### Notas
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| POST | /notes | Crear nota | Access |
| GET | /notes | Listar notas propias | Access |
| GET | /notes/:id | Obtener nota | Access |
| PATCH | /notes/:id | Actualizar nota | Access |
| DELETE | /notes/:id | Eliminar nota | Access |

## Verificación Rápida

```bash
# Registrar usuario
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c cookies.txt

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c cookies.txt

# Crear nota (usar access_token de la respuesta)
curl -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"title":"Mi nota","content":"Contenido de prueba"}'
```

## Postman

Importar la colección desde `docs/securenotes-postman-collection.json`.
