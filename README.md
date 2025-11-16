# Next.js Frontend para QuickPost AI

Resumen
- Frontend en Next.js (TypeScript) que consume el backend QuickPost AI (NestJS).
- Autenticación JWT, autorización por roles (admin, user), estado con Zustand, validación con React Hook Form + Zod.

Requisitos
- Node 16+
- Variables de entorno (ver .env.example)
- Backend desplegado y accesible (NEXT_PUBLIC_API_URL)

Scripts
- npm run dev — arranca en localhost:3000
- npm run build — compila producción
- npm run start — inicia servidor de producción
- npm run lint — lint
- npm run format — formateo

Endpoints esperados (ajustar a la API real)
- POST /auth/login -> { accessToken, user: { id, name, email, role: { id, name } } }
- CRUD para roles, users, categories, platforms, templates, posts, generations, reports
- Paginación con page & limit

Notas
- En demo usamos localStorage para el token. En producción usar cookie httpOnly.
- Si tienes Swagger/OpenAPI pásalo y adapto types automáticamente.
