# INFORME TÉCNICO - PROYECTO FINAL
## QuickPost AI - API Backend con NestJS

**Equipo:** Tres Mosqueteros  
**Curso:** Computación III  
**Fecha:** Octubre 2025  
**Branch:** feature/dtos-validations-endpoints

---

## 1. INTRODUCCIÓN

### 1.1 Descripción del Proyecto

QuickPost AI es una API REST desarrollada con NestJS que proporciona servicios backend para una plataforma de generación y gestión de contenido para redes sociales. El sistema permite a los usuarios crear, administrar y publicar contenido utilizando inteligencia artificial, gestionar múltiples plataformas sociales, y controlar el acceso mediante un sistema de roles.

### 1.2 Objetivos del Sistema

- Proporcionar una API RESTful robusta y escalable
- Implementar validación de datos en todas las operaciones
- Gestionar persistencia de datos con PostgreSQL
- Documentar automáticamente la API con Swagger/OpenAPI
- Implementar control de acceso basado en roles (RBAC)
- Integrar servicios de IA para generación de contenido

---

## 2. TECNOLOGÍAS Y CONFIGURACIÓN

### 2.1 Stack Tecnológico

El proyecto utiliza las siguientes tecnologías principales:

#### Framework y Runtime
- **NestJS v11.0.1**: Framework progresivo de Node.js para aplicaciones del lado del servidor
- **Node.js**: Runtime de JavaScript
- **TypeScript v5.7.3**: Superset tipado de JavaScript

#### Base de Datos y ORM
- **PostgreSQL 15**: Sistema de gestión de base de datos relacional
- **TypeORM v0.3.27**: ORM (Object-Relational Mapping) para TypeScript
- **pg v8.16.3**: Driver nativo de PostgreSQL para Node.js

#### Validación y Transformación
- **class-validator v0.14.2**: Validación basada en decoradores
- **class-transformer v0.5.1**: Transformación de objetos planos a instancias de clase

#### Documentación
- **@nestjs/swagger v11.2.0**: Generación automática de documentación OpenAPI
- **swagger-ui-express v5.0.1**: Interfaz visual para la documentación de la API

#### Seguridad
- **bcryptjs v3.0.2**: Hashing de contraseñas

#### Inteligencia Artificial
- **@google/generative-ai v0.21.0**: SDK de Google Gemini para generación de contenido con IA

#### Testing
- **Jest v30.0.0**: Framework de testing
- **Supertest v7.0.0**: Testing de endpoints HTTP
- **@nestjs/testing v11.0.1**: Utilidades de testing para NestJS

### 2.2 Configuración del Servidor

El archivo `main.ts` configura el servidor de la siguiente manera:

```typescript
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Validación global con pipes
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  // Configuración de Swagger
  if (process.env.SWAGGER_ENABLED !== 'false') {
    const config = new DocumentBuilder()
      .setTitle('QuickPost AI API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document); 
  }

  await app.listen(process.env.PORT ?? 3000);
}
```

**Características de la configuración:**

- **ValidationPipe Global**: Valida automáticamente todos los DTOs entrantes
  - `whitelist: true` - Elimina propiedades no definidas en los DTOs
  - `forbidNonWhitelisted: true` - Rechaza requests con propiedades extra
  - `transform: true` - Transforma payloads a instancias de DTO
  - `enableImplicitConversion: true` - Convierte tipos automáticamente

- **Swagger UI**: Disponible en `/api` cuando está habilitado
- **Puerto**: Configurable vía variable de entorno (default: 3000)

### 2.3 Configuración de Base de Datos

La conexión a PostgreSQL se configura en `app.module.ts` utilizando TypeORM:

```typescript
TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5433', 10),
    username: process.env.DATABASE_USERNAME || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'quickpost_ai',
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
    autoLoadEntities: true,
    synchronize: true,
    logging: process.env.TYPEORM_LOGGING === 'true',
  }),
}),
```

**Parámetros de conexión:**

| Variable | Default | Descripción |
|----------|---------|-------------|
| `DATABASE_HOST` | localhost | Host de PostgreSQL |
| `DATABASE_PORT` | 5433 | Puerto de PostgreSQL |
| `DATABASE_USERNAME` | postgres | Usuario de la base de datos |
| `DATABASE_PASSWORD` | postgres | Contraseña del usuario |
| `DATABASE_NAME` | quickpost_ai | Nombre de la base de datos |
| `DATABASE_SSL` | false | Habilita conexión SSL |
| `TYPEORM_LOGGING` | false | Logs de queries SQL |

**Configuración Docker:**

El archivo `docker-compose.yml` proporciona un contenedor PostgreSQL:

```yaml
services:
  postgres:
    image: postgres:15-alpine
    container_name: quickpost_db
    restart: always
    ports:
      - '5433:5432'
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: quickpost_ai
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

### 2.4 Módulos del Sistema

El `AppModule` importa los siguientes módulos funcionales:

1. **ConfigModule** - Gestión de variables de entorno (global)
2. **TypeOrmModule** - Conexión y configuración de base de datos
3. **CommonModule** - Servicios compartidos (logging, guards, decorators)
4. **RolesModule** - Gestión de roles de usuario
5. **UsersModule** - Gestión de usuarios
6. **CategoriesModule** - Categorías de contenido
7. **TemplatesModule** - Plantillas de posts
8. **PostsModule** - Posts y publicaciones
9. **GenerationsModule** - Generación de contenido con IA
10. **PlatformsModule** - Plataformas de redes sociales
11. **ReportsModule** - Reportes y estadísticas

### 2.5 Scripts Disponibles

```json
{
  "start": "nest start",
  "start:dev": "nest start --watch",
  "start:prod": "node dist/main",
  "build": "nest build",
  "test": "jest",
  "test:e2e": "jest --config ./test/jest-e2e.json",
  "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
  "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\""
}
```

---

## 3. ARQUITECTURA DE BASE DE DATOS

### 3.1 Modelo de Datos

El sistema utiliza PostgreSQL con TypeORM para gestionar 10 entidades principales organizadas en un esquema relacional. Todas las tablas utilizan claves primarias UUID excepto `Platform` que usa el nombre como clave primaria.

### 3.2 Entidades del Sistema

#### 3.2.1 Role (Roles de Usuario)

**Tabla:** `role`

```typescript
@Entity('role')
@Unique(['name'])
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => User, (user) => user.role)
  users: User[];
}
```

**Campos:**
- `id` (UUID, PK): Identificador único del rol
- `name` (VARCHAR 100, UNIQUE): Nombre del rol (ej: "admin", "user")
- `description` (VARCHAR 255, NULL): Descripción opcional del rol
- `created_at` (TIMESTAMP): Fecha de creación

**Relaciones:**
- **OneToMany** → `User`: Un rol puede tener múltiples usuarios

**Constraints:**
- Unique constraint en `name`

---

#### 3.2.2 User (Usuarios)

**Tabla:** `user`

```typescript
@Entity('user')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @ManyToOne(() => Role, { onDelete: 'RESTRICT', eager: true })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date | null;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único del usuario
- `email` (VARCHAR 255, UNIQUE): Correo electrónico del usuario
- `name` (VARCHAR 100): Nombre del usuario
- `password_hash` (VARCHAR 255): Contraseña hasheada con bcrypt
- `role_id` (UUID, FK): Referencia al rol del usuario
- `created_at` (TIMESTAMP): Fecha de creación
- `updated_at` (TIMESTAMP): Fecha de última actualización
- `deleted_at` (TIMESTAMP, NULL): Fecha de borrado lógico (soft delete)

**Relaciones:**
- **ManyToOne** → `Role` (onDelete: RESTRICT, eager): Cada usuario tiene un rol
- **OneToMany** → `Post`: Un usuario puede tener múltiples posts
- **OneToMany** → `Generation`: Un usuario puede tener múltiples generaciones
- **OneToMany** → `Template`: Un usuario puede tener múltiples plantillas

**Indexes:**
- Índice único en `email`

**Características:**
- Soft delete habilitado con `DeleteDateColumn`
- Eager loading del rol

---

#### 3.2.3 Category (Categorías)

**Tabla:** `category`

```typescript
@Entity('category')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'varchar', length: 7, nullable: true })
  color?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único de la categoría
- `name` (VARCHAR 50): Nombre de la categoría
- `description` (TEXT, NULL): Descripción opcional
- `color` (VARCHAR 7, NULL): Color en formato hexadecimal (ej: #FF5733)
- `created_at` (TIMESTAMP): Fecha de creación

**Relaciones:**
- Referenciada por `Template` y `Post`

---

#### 3.2.4 Platform (Plataformas Sociales)

**Tabla:** `platform`

```typescript
@Entity('platform')
export class Platform {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  name: string;

  @OneToMany(() => PostPlatform, (pp) => pp.platform)
  postPlatforms: PostPlatform[];
}
```

**Campos:**
- `name` (VARCHAR 100, PK): Nombre de la plataforma (ej: "Twitter", "Facebook")

**Relaciones:**
- **OneToMany** → `PostPlatform`: Una plataforma puede estar asociada a múltiples posts

**Características:**
- Usa el nombre como clave primaria en lugar de UUID

---

#### 3.2.5 Template (Plantillas de Contenido)

**Tabla:** `template`

```typescript
@Entity('template')
export class Template {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text' })
  prompt: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category?: Category | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'usage_count', type: 'int', default: 0 })
  usageCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único de la plantilla
- `name` (VARCHAR 100): Nombre de la plantilla
- `prompt` (TEXT): Prompt para generación de contenido
- `user_id` (UUID, FK): Propietario de la plantilla
- `category_id` (UUID, FK, NULL): Categoría asociada
- `is_active` (BOOLEAN, DEFAULT true): Estado activo/inactivo
- `usage_count` (INT, DEFAULT 0): Contador de usos
- `created_at` (TIMESTAMP): Fecha de creación

**Relaciones:**
- **ManyToOne** → `User` (onDelete: CASCADE, eager): Cada plantilla pertenece a un usuario
- **ManyToOne** → `Category` (onDelete: SET NULL, nullable): Puede tener una categoría

---

#### 3.2.6 Post (Publicaciones)

**Tabla:** `post`

```typescript
export enum PostStatus {
  Draft = 'draft',
  Scheduled = 'scheduled',
  Published = 'published',
  Archived = 'archived',
}

@Entity('post')
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL', eager: true })
  @JoinColumn({ name: 'category_id' })
  category?: Category | null;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'character_count', type: 'int', default: 0 })
  characterCount: number;

  @Index()
  @Column({ type: 'varchar', length: 20, default: PostStatus.Draft })
  status: PostStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date | null;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único del post
- `user_id` (UUID, FK): Autor del post
- `category_id` (UUID, FK, NULL): Categoría del post
- `title` (VARCHAR 200): Título del post
- `content` (TEXT): Contenido del post
- `character_count` (INT, DEFAULT 0): Contador de caracteres
- `status` (VARCHAR 20, DEFAULT 'draft', INDEXED): Estado del post
- `created_at` (TIMESTAMP): Fecha de creación
- `updated_at` (TIMESTAMP): Fecha de actualización
- `deleted_at` (TIMESTAMP, NULL): Fecha de borrado lógico

**Relaciones:**
- **ManyToOne** → `User` (onDelete: CASCADE, eager)
- **ManyToOne** → `Category` (onDelete: SET NULL, eager, nullable)
- **OneToMany** → `PostPlatform` (cascade): Posts pueden publicarse en múltiples plataformas
- **OneToMany** → `PostFavorite`: Posts pueden ser marcados como favoritos

**Indexes:**
- Índice en `status` para búsquedas rápidas

**Características:**
- Soft delete habilitado
- Eager loading de user y category

---

#### 3.2.7 PostPlatform (Relación Post-Plataforma)

**Tabla:** `post_platform` (Tabla intermedia)

```typescript
@Entity('post_platform')
export class PostPlatform {
  @PrimaryColumn('uuid', { name: 'post_id' })
  postId: string;

  @PrimaryColumn('varchar', { name: 'platform_name', length: 100 })
  platformName: string;

  @ManyToOne(() => Post, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post: Post;

  @ManyToOne(() => Platform, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'platform_name', referencedColumnName: 'name' })
  platform: Platform;
}
```

**Campos (Clave Compuesta):**
- `post_id` (UUID, PK): Referencia al post
- `platform_name` (VARCHAR 100, PK): Referencia a la plataforma

**Relaciones:**
- **ManyToOne** → `Post` (onDelete: CASCADE)
- **ManyToOne** → `Platform` (onDelete: CASCADE)

**Características:**
- Implementa relación Many-to-Many entre Post y Platform
- Clave primaria compuesta

---

#### 3.2.8 PostFavorite (Favoritos de Usuarios)

**Tabla:** `post_favorite` (Tabla intermedia)

```typescript
@Entity('post_favorite')
export class PostFavorite {
  @PrimaryColumn('uuid', { name: 'user_id' })
  userId: string;

  @PrimaryColumn('uuid', { name: 'post_id' })
  postId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Post, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post: Post;
}
```

**Campos (Clave Compuesta):**
- `user_id` (UUID, PK): Usuario que marca como favorito
- `post_id` (UUID, PK): Post marcado como favorito
- `created_at` (TIMESTAMP): Fecha en que se marcó como favorito

**Relaciones:**
- **ManyToOne** → `User` (onDelete: CASCADE)
- **ManyToOne** → `Post` (onDelete: CASCADE)

**Características:**
- Implementa relación Many-to-Many entre User y Post
- Registra timestamp de cuando se marcó el favorito

---

#### 3.2.9 Generation (Generaciones de IA)

**Tabla:** `generation`

```typescript
@Entity('generation')
export class Generation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Post, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'post_id' })
  post?: Post | null;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ type: 'text' })
  result: string;

  @Column({ type: 'varchar', length: 50 })
  model: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  platform?: string | null;

  @Column({ name: 'tokens_used', type: 'int', nullable: true })
  tokensUsed?: number | null;

  @Column({ name: 'response_time', type: 'int', nullable: true })
  responseTime?: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único de la generación
- `user_id` (UUID, FK): Usuario que solicitó la generación
- `post_id` (UUID, FK, NULL): Post asociado si se convirtió en publicación
- `prompt` (TEXT): Prompt enviado al modelo de IA
- `result` (TEXT): Resultado generado por la IA
- `model` (VARCHAR 50): Nombre del modelo usado (ej: "gemini-pro")
- `platform` (VARCHAR 20, NULL): Plataforma objetivo
- `tokens_used` (INT, NULL): Tokens consumidos en la generación
- `response_time` (INT, NULL): Tiempo de respuesta en milisegundos
- `created_at` (TIMESTAMP): Fecha de generación

**Relaciones:**
- **ManyToOne** → `User` (onDelete: CASCADE, eager)
- **ManyToOne** → `Post` (onDelete: SET NULL, nullable)

**Características:**
- Almacena métricas de uso (tokens, tiempo de respuesta)
- Permite rastrear qué generaciones se convirtieron en posts

---

#### 3.2.10 Report (Reportes)

**Tabla:** `report`

```typescript
export type ReportableType = 'USER' | 'POST';

@Entity('report')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_reporter' })
  userReporter: string;

  @Column({ type: 'varchar', length: 255 })
  reason: string;

  @Column('uuid', { name: 'reportable_id' })
  reportableId: string;

  @Column({ name: 'reportable_type', type: 'varchar', length: 20 })
  reportableType: ReportableType;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

**Campos:**
- `id` (UUID, PK): Identificador único del reporte
- `user_reporter` (UUID): Usuario que realiza el reporte
- `reason` (VARCHAR 255): Razón del reporte
- `reportable_id` (UUID): ID del elemento reportado
- `reportable_type` (VARCHAR 20): Tipo de elemento ('USER' o 'POST')
- `created_at` (TIMESTAMP): Fecha del reporte

**Características:**
- Implementa patrón polimórfico para reportar diferentes tipos de entidades
- No usa FK formales para permitir flexibilidad en el tipo reportado

---

### 3.3 Diagrama de Relaciones

```
┌─────────────┐         ┌──────────────┐
│    Role     │────────<│     User     │
└─────────────┘    1:N  └──────────────┘
                             │ 1:N
                  ┌──────────┼──────────┬──────────┐
                  │          │          │          │
                  ▼          ▼          ▼          ▼
          ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
          │   Post   │ │Generation│ │ Template │ │ Report   │
          └──────────┘ └──────────┘ └──────────┘ └──────────┘
               │             │             │
        ┌──────┼──────┐     │             │
        │      │      │     │             │
        ▼      ▼      ▼     ▼             ▼
┌────────────┐│ ┌─────────────┐    ┌──────────┐
│  Category  ││ │PostPlatform │    │ Category │
└────────────┘│ └─────────────┘    └──────────┘
              │        │
              ▼        ▼
      ┌─────────────────────┐
      │   PostFavorite      │
      └─────────────────────┘
              │
              ▼
      ┌─────────────┐
      │  Platform   │
      └─────────────┘
```

### 3.4 Políticas de Integridad Referencial

**Cascade Deletes:**
- `User` → `Post`, `Generation`, `Template`: ON DELETE CASCADE
- `Post` → `PostPlatform`, `PostFavorite`: ON DELETE CASCADE

**Set NULL:**
- `Category` → `Post`, `Template`: ON DELETE SET NULL
- `Post` → `Generation`: ON DELETE SET NULL

**Restrict:**
- `Role` → `User`: ON DELETE RESTRICT (no se puede eliminar un rol en uso)

**Soft Deletes:**
- `User` y `Post` implementan borrado lógico con `DeleteDateColumn`

---

## 4. AUTENTICACIÓN Y AUTORIZACIÓN

### 4.1 Sistema de Control de Acceso Basado en Roles (RBAC)

El proyecto implementa un sistema de autorización basado en roles (Role-Based Access Control) utilizando guards y decoradores personalizados de NestJS. **Nota:** El sistema actualmente no cuenta con un módulo de autenticación (login/JWT) implementado, pero la infraestructura de autorización está completamente funcional.

### 4.2 Componentes de Autorización

#### 4.2.1 RolesGuard

**Ubicación:** `src/common/guards/roles.guard.ts`

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.role?.name) {
      throw new ForbiddenException('Insufficient role');
    }
    const hasRole = requiredRoles.includes(user.role.name);
    if (!hasRole) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
```

**Funcionalidad:**
1. Extrae los roles requeridos desde los metadatos del endpoint usando `Reflector`
2. Si no hay roles requeridos, permite el acceso (endpoint público)
3. Obtiene el objeto `user` del request (debe ser inyectado por middleware previo)
4. Valida que el usuario tenga un rol asignado
5. Verifica si el rol del usuario está incluido en los roles permitidos
6. Lanza `ForbiddenException` (403) si no tiene permisos suficientes

**Características:**
- Lee metadatos a nivel de método y clase (herencia de decoradores)
- Permite múltiples roles por endpoint
- Endpoints sin decorador `@Roles()` son de acceso libre

---

#### 4.2.2 Decorador @Roles

**Ubicación:** `src/common/decorators/roles.decorator.ts`

```typescript
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
```

**Uso:**
```typescript
@Roles('admin')              // Solo administradores
@Roles('user', 'admin')      // Usuarios o administradores
```

**Funcionalidad:**
- Decorador de método que establece metadatos con los roles permitidos
- Recibe uno o más nombres de roles como argumentos
- Utilizado por `RolesGuard` para determinar permisos

---

#### 4.2.3 Decorador @GetUser

**Ubicación:** `src/common/decorators/get-user.decorator.ts`

```typescript
export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return null;
    }

    return data ? user[data] : user;
  },
);
```

**Uso:**
```typescript
@Get('profile')
getProfile(@GetUser() user: User) { /* ... */ }

@Post('create')
create(@GetUser('id') userId: string) { /* ... */ }
```

**Funcionalidad:**
- Extrae el objeto `user` del request HTTP
- Permite obtener el usuario completo o una propiedad específica
- Retorna `null` si no hay usuario en el request
- Simplifica el acceso a datos del usuario autenticado

---

### 4.3 Aplicación en Controladores

Los controladores protegen sus endpoints aplicando el guard a nivel de clase y especificando roles por método:

**Ejemplo:** `categories.controller.ts`

```typescript
@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(RolesGuard)        // ← Guard aplicado a nivel de controlador
@Controller('categories')
export class CategoriesController {

  @Post()
  @Roles('admin')             // ← Solo administradores pueden crear
  @ApiOperation({ summary: 'Crear nueva categoría (solo admin)' })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()                       // ← Sin @Roles() = acceso público
  @ApiOperation({ summary: 'Listar todas las categorías' })
  findAll() {
    return this.categoriesService.findAll();
  }

  @Patch(':id')
  @Roles('admin')             // ← Solo administradores pueden editar
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }
}
```

**Configuración de Swagger:**
- `@ApiBearerAuth()`: Indica que el endpoint requiere token Bearer en Swagger UI
- Se documenta en cada operación si requiere rol de admin

---

### 4.4 Matriz de Permisos por Módulo

| Módulo | Endpoint | HTTP | Roles Permitidos |
|--------|----------|------|------------------|
| **Roles** | Todos los endpoints | POST/GET/PATCH/DELETE | `admin` |
| **Users** | Create, Update, Delete, FindAll | POST/PATCH/DELETE/GET | `admin` |
| **Users** | Follow, Unfollow, Followers, Following | POST/DELETE/GET | `user`, `admin` |
| **Categories** | Create, Update, Delete | POST/PATCH/DELETE | `admin` |
| **Categories** | FindAll, Count, FindOne | GET | Público (sin rol) |
| **Platforms** | Create, Update, Delete | POST/PATCH/DELETE | `admin` |
| **Platforms** | FindAll, Count, FindOne | GET | Público (sin rol) |
| **Templates** | Todos los endpoints | POST/GET/PATCH/DELETE | `user`, `admin` |
| **Posts** | Todos los endpoints | POST/GET/PATCH/DELETE | `user`, `admin` |
| **Generations** | Create, FindAll, FindOne, Delete, Stats | POST/GET/DELETE | `user`, `admin` |
| **Generations** | FindAllAdmin | GET | `admin` |
| **Reports** | Create, FindMine | POST/GET | `user`, `admin` |
| **Reports** | FindAll, Delete | GET/DELETE | `admin` |

---

### 4.5 Flujo de Autorización

```
1. Request HTTP → Endpoint
         ↓
2. @UseGuards(RolesGuard) se activa
         ↓
3. RolesGuard extrae metadatos @Roles()
         ↓
4. Si no hay @Roles() → ✅ Permite acceso
         ↓
5. Lee request.user (debe estar inyectado)
         ↓
6. Valida que user.role.name exista
         ↓
7. Compara role.name con roles permitidos
         ↓
8. ✅ Match → Permite acceso
   ❌ No match → 403 ForbiddenException
```

---

### 4.6 Limitaciones Actuales

**Autenticación No Implementada:**
- ⚠️ No existe módulo de login/registro
- ⚠️ No se generan tokens JWT
- ⚠️ No hay middleware que inyecte `request.user`
- ⚠️ Los tests E2E mocean manualmente el objeto `user` en los requests

**Implementación en Tests:**

Los tests E2E simulan autenticación inyectando el usuario directamente:

```typescript
// Simulación de usuario admin
const mockAdminUser = {
  id: 'admin-uuid',
  email: 'admin@test.com',
  name: 'Admin User',
  role: { id: 'role-uuid', name: 'admin', description: 'Administrator' }
};

// Inyección manual en el request
await request(app.getHttpServer())
  .post('/categories')
  .send(categoryData)
  .set('user', JSON.stringify(mockAdminUser)); // ← Mock manual
```

**Próximos Pasos Recomendados:**
1. Implementar módulo de autenticación con JWT
2. Crear estrategia Passport para validar tokens
3. Middleware que extraiga y valide el token del header `Authorization`
4. Endpoints de login y registro en `UsersModule`

---

### 4.7 Seguridad de Contraseñas

Aunque la autenticación no está completa, las contraseñas se almacenan de forma segura:

- **Librería:** `bcryptjs` v3.0.2
- **Hash:** Contraseñas hasheadas antes de guardar en BD
- **Campo:** `user.password_hash` (VARCHAR 255)
- **Validación:** Pendiente implementar en servicio de login

---

## 5. DOCUMENTACIÓN DE ENDPOINTS
