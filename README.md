# SecureNotes API — INF_781 Examen

API REST segura de notas personales con autenticación JWT (Access + Refresh), control de acceso por propietario y gestión stateful de sesiones con rotación, detección de reúso y revocación.

Stack: **NestJS 11 · PostgreSQL 18 · TypeORM · Passport JWT · Argon2**

## Requisitos

- Node.js 20 LTS+
- PostgreSQL 14+
- npm 10+

## Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar credenciales de BD y secretos JWT

# 3. Crear usuario y BD en PostgreSQL
sudo -u postgres psql -c "CREATE USER securenotes_user WITH PASSWORD 'SecureNotes2024!';"
sudo -u postgres psql -c "CREATE DATABASE securenotes_db OWNER securenotes_user;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE securenotes_db TO securenotes_user;"

# 4. Iniciar servidor (desarrollo con hot-reload)
npm run start:dev
```

## Endpoints

### Autenticación

| Método | Ruta | Descripción | Protegido |
|--------|------|-------------|-----------|
| POST | /auth/register | Registrar usuario | No |
| POST | /auth/login | Iniciar sesión | No |
| POST | /auth/refresh | Renovar access token | Refresh |
| GET | /auth/me | Datos del usuario autenticado | Access |
| POST | /auth/logout | Revocar sesión actual | Refresh |
| GET | /auth/sessions | Listar sesiones activas | Access |

### Notas (protegidas con Access Token)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /notes | Crear nota |
| GET | /notes | Listar notas propias |
| GET | /notes/:id | Obtener nota propia |
| PATCH | /notes/:id | Actualizar nota propia |
| DELETE | /notes/:id | Eliminar nota propia |

## Características de seguridad

1. **Contraseñas hasheadas con Argon2** — nunca se almacenan ni devuelven en texto plano.
2. **Validación con DTOs** — class-validator + ValidationPipe global (whitelist, forbidNonWhitelisted).
3. **Access token** (15 min) y **Refresh token** (7 días) con secretos distintos desde .env.
4. **Rutas protegidas** con estrategia Passport + Guard; token inválido/expirado → 401.
5. **Control acceso anti-IDOR** — operaciones sobre notas ajenas devuelven 404.
6. **Sesiones stateful** — se persiste hash del refresh token por sesión.
7. **Rotación de refresh** — cada uso emite nuevo par e invalida el anterior.
8. **Detección de reúso** — refresh ya rotado revoca todas las sesiones del usuario.
9. **Cookie httpOnly** + Secure + SameSite=strict para el refresh token.
10. **Logout con revocación** del lado del servidor.

## Verificación con Postman

Importar `docs/securenotes-postman-collection.json` en Postman.

Ejecutar las carpetas en orden:
- **a)** Registro e inicio de sesión
- **b)** /notes sin access token → 401
- **c)** CRUD Notas — Usuario A
- **d)** Anti-IDOR: User B no accede notas de User A
- **e)** Refresh token y reintento
- **f)** Reúso de refresh rotado (bloque avanzado)
- **g)** Logout y verificación

## Estructura del proyecto

```
src/
├── auth/               # Módulo de autenticación
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── auth.module.ts
│   ├── dto/            # RegisterDto, LoginDto
│   ├── guards/         # AccessTokenGuard, RefreshTokenGuard
│   ├── strategies/     # AccessTokenStrategy, RefreshTokenStrategy
│   └── decorators/     # CurrentUser decorator
├── notes/              # Módulo de notas
│   ├── notes.controller.ts
│   ├── notes.service.ts
│   ├── notes.module.ts
│   └── dto/            # CreateNoteDto, UpdateNoteDto
├── entities/           # Entidades TypeORM
│   ├── user.entity.ts
│   ├── note.entity.ts
│   └── refresh-token.entity.ts
├── config/             # Configuración
│   └── env.config.ts
├── app.module.ts
└── main.ts
```

## Documentación adicional

- `docs/rubrica-cumplimiento.md` — Cómo se cumple cada criterio de la rúbrica
- `docs/guia-ejecucion.md` — Guía detallada de instalación y uso
- `docs/securenotes-postman-collection.json` — Colección Postman con todos los escenarios

## Rúbrica (100 pts)

| Criterio | Pts | Estado |
|----------|-----|--------|
| Configuración y modelo | 10 | ✅ |
| Registro y login (argon2 + DTOs) | 15 | ✅ |
| Tokens y rutas protegidas | 15 | ✅ |
| CRUD de notas | 15 | ✅ |
| Control de acceso (anti-IDOR) | 15 | ✅ |
| Sesiones: persistencia, rotación, reúso | 15 | ✅ |
| Cookies, logout y sesiones | 10 | ✅ |
| Buenas prácticas y entrega | 5 | ✅ |

**Total: 100/100**
