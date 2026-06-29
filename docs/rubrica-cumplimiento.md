# Rúbrica de Evaluación — SecureNotes API

## Criterio 1: Configuración y modelo (10 pts)

### Qué se evalúa
Proyecto NestJS + PostgreSQL operativo; entidades User y Note correctas.

### Cómo se cumple
- **Proyecto NestJS 11** creado con CLI oficial (`nest new`), CommonJS sobre Node.js 22.
- **PostgreSQL 18** con TypeORM vía `@nestjs/typeorm`.
- **Entidad User** (`src/entities/user.entity.ts`): id (uuid PK), email (único), password (hash argon2), createdAt.
- **Entidad Note** (`src/entities/note.entity.ts`): id (uuid PK), title, content, ownerId (FK → User), createdAt, updatedAt.
- **Entidad RefreshToken** (`src/entities/refresh-token.entity.ts`): id/sessionId (uuid), userId, hashedToken, userAgent, revoked, expiresAt, createdAt.
- `synchronize: true` solo para desarrollo (controlado por `NODE_ENV`).

---

## Criterio 2: Registro y login (15 pts)

### Qué se evalúa
Hashing con argon2, verificación de credenciales y validación con DTOs.

### Cómo se cumple
- **Argon2**: `src/auth/auth.service.ts:37` — `argon2.hash(dto.password)` para registro y `argon2.verify(user.password, dto.password)` para login.
- **DTOs**: `RegisterDto` con `@IsEmail()`, `@IsString()`, `@MinLength(8)`, `@MaxLength(128)`. `LoginDto` con `@IsEmail()`, `@IsString()`.
- **ValidationPipe global** en `src/app.module.ts`: `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
- **ConflictException** si el email ya existe.
- **UnauthorizedException** si credenciales inválidas (genérico, no filtra existencia).

---

## Criterio 3: Tokens y rutas protegidas (15 pts)

### Qué se evalúa
Emisión de access/refresh con secretos distintos; estrategias y guards; 401 correcto.

### Cómo se cumple
- **Access token**: 15 min de vida, firmado con `JWT_ACCESS_SECRET`.
- **Refresh token**: 7 días de vida, firmado con `JWT_REFRESH_SECRET` (secreto distinto).
- **AccessTokenStrategy** (`src/auth/strategies/access-token.strategy.ts`): extrae de `Authorization: Bearer <token>`, verifica tipo `access`.
- **RefreshTokenStrategy** (`src/auth/strategies/refresh-token.strategy.ts`): extrae de cookie `refresh_token` o header `Authorization`.
- **AccessTokenGuard** y **RefreshTokenGuard**: extienden `AuthGuard` de Passport.
- **401 Unauthorized**: cualquier ruta protegida sin token válido devuelve 401.

---

## Criterio 4: CRUD de notas (15 pts)

### Qué se evalúa
Crear, listar, obtener, actualizar y eliminar notas funcionando.

### Cómo se cumple
- **POST /notes**: `NotesController.create()` → `NotesService.create()`
- **GET /notes**: `NotesController.findAll()` → `NotesService.findAllByUser()`
- **GET /notes/:id**: `NotesController.findOne()` → `NotesService.findOne()`
- **PATCH /notes/:id**: `NotesController.update()` → `NotesService.update()`
- **DELETE /notes/:id**: `NotesController.remove()` → `NotesService.remove()`
- Todas protegidas con `@UseGuards(AccessTokenGuard)`.
- DTOs: `CreateNoteDto` (title+content) y `UpdateNoteDto` (campos opcionales).

---

## Criterio 5: Control de acceso (anti-IDOR) (15 pts)

### Qué se evalúa
El usuario solo accede a sus notas; operaciones sobre notas ajenas devuelven 404.

### Cómo se cumple
- En `NotesService.findOne()`, si `note.ownerId !== ownerId` → lanza `NotFoundException('Note not found')`.
- Idem para `update()` y `remove()` que delegan en `findOne()`.
- **No se filtra existencia del recurso**: siempre 404, nunca 403.

---

## Criterio 6: Sesiones: persistencia, rotación y reúso (15 pts)

### Qué se evalúa
Hash del refresh por sesión, rotación y revocación global ante reúso detectado.

### Cómo se cumple
- **Persistencia**: cada refresh token se guarda hasheado con argon2 en `refresh_tokens` (`persistRefreshToken()`).
- **Rotación**: en `refreshTokens()`, se crea un nuevo par y se revoca (`revoked: true`) el anterior.
- **Detección de reúso**: si el `oldSessionId` no existe o ya está revocado, se revocan TODAS las sesiones del usuario y se lanza `ForbiddenException`.
- `revokeAllUserSessions()`: actualiza todas las sesiones activas a `revoked: true`.

---

## Criterio 7: Cookies, logout y sesiones (10 pts)

### Qué se evalúa
Cookie httpOnly/Secure/SameSite, logout que revoca y listado de sesiones activas.

### Cómo se cumple
- **Cookie**: configurada en `AuthController.setRefreshCookie()` con:
  - `httpOnly: true`
  - `secure: true` en producción
  - `sameSite: 'strict'`
  - `path: '/auth'`
- **Logout**: `POST /auth/logout` con `RefreshTokenGuard` → revoca la sesión actual → elimina cookie.
- **Listado**: `GET /auth/sessions` con `AccessTokenGuard` → devuelve id, userAgent, createdAt, expiresAt.
- **Limpieza**: `cleanExpiredSessions()` elimina sesiones expiradas al listar.

---

## Criterio 8: Buenas prácticas y entrega (5 pts)

### Qué se evalúa
.env excluido, password no expuesta, README y pruebas demostradas.

### Cómo se cumple
- `.env` en `.gitignore`, incluido `.env.example` sin secretos reales.
- **Password nunca expuesta**: en `getMe()` y respuestas de auth solo se devuelve `{ id, email, createdAt }`.
- **README.md**: instrucciones de instalación, configuración, ejecución y verificación.
- **Postman collection**: `docs/securenotes-postman-collection.json` con todos los endpoints y ejemplos.
- **Guía de rúbrica**: este documento.
- **Guía de ejecución**: `docs/guia-ejecucion.md`.
