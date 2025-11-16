import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('PostsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdPostId: string;
  const userId: string = '123e4567-e89b-12d3-a456-426614174000';
  const roleId: string = '223e4567-e89b-12d3-a456-426614174001';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    dataSource = moduleFixture.get(DataSource);
    await dataSource.synchronize(true);

    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) 
       VALUES ($1, 'user', 'Usuario estándar')`,
      [roleId],
    );

    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) 
       VALUES ($1, 'test@test.com', 'Test User', 'hashed_password', $2)`,
      [userId, roleId],
    );

    await dataSource.manager.query(
      `INSERT INTO platform (name) 
       VALUES ('Twitter'), ('LinkedIn')`,
    );

    await dataSource.manager.query(
      `INSERT INTO category (id, name) 
       VALUES ('323e4567-e89b-12d3-a456-426614174002', 'Tecnología')`,
    );
  });

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.manager.query(`DELETE FROM post_favorite`);
      await dataSource.manager.query(`DELETE FROM post_platform`);
      await dataSource.manager.query(`DELETE FROM post`);
      await dataSource.manager.query(`DELETE FROM category`);
      await dataSource.manager.query(`DELETE FROM platform`);
      await dataSource.manager.query(`DELETE FROM "user"`);
      await dataSource.manager.query(`DELETE FROM role`);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /posts', () => {
    it('debe crear un post exitosamente', () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({
          title: 'Test Post E2E',
          content: 'Contenido de prueba para validar DTOs y servicio completo',
          platforms: ['Twitter', 'LinkedIn'],
          status: 'draft',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.title).toBe('Test Post E2E');
          expect(res.body.postPlatforms).toHaveLength(2);
          expect(res.body.characterCount).toBe(57);
          createdPostId = res.body.id;
        });
    });

    it('debe fallar con título muy corto', () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({
          title: 'Hi',
          content: 'Contenido válido de más de 10 caracteres',
          platforms: ['Twitter'],
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('title must be longer than or equal to 3 characters'),
            ]),
          );
        });
    });

    it('debe fallar con contenido muy corto', () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({
          title: 'Título Válido',
          content: 'Corto',
          platforms: ['Twitter'],
        })
        .expect(400);
    });

    it('debe fallar sin plataformas', () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({
          title: 'Título válido largo',
          content: 'Contenido válido de más de 10 caracteres',
          platforms: [],
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Debes seleccionar al menos una plataforma');
        });
    });

    it('debe fallar con plataforma inexistente', () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({
          title: 'Título válido largo',
          content: 'Contenido válido de más de 10 caracteres',
          platforms: ['Facebook'],
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Plataformas no encontradas: Facebook');
        });
    });
  });

  describe('GET /posts', () => {
    it('debe listar todos los posts', () => {
      return request(app.getHttpServer())
        .get('/posts')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
        });
    });

    it('debe filtrar por status', () => {
      return request(app.getHttpServer())
        .get('/posts?status=draft')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((post) => post.status === 'draft')).toBe(true);
        });
    });

    it('debe filtrar por plataforma', () => {
      return request(app.getHttpServer())
        .get('/posts?platform=Twitter')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('GET /posts/:id', () => {
    it('debe obtener un post por ID', () => {
      return request(app.getHttpServer())
        .get(`/posts/${createdPostId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdPostId);
          expect(res.body).toHaveProperty('postPlatforms');
          expect(res.body).toHaveProperty('user');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/posts/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con post inexistente', () => {
      return request(app.getHttpServer())
        .get('/posts/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrado');
        });
    });
  });

  describe('PATCH /posts/:id', () => {
    it('debe actualizar un post', () => {
      return request(app.getHttpServer())
        .patch(`/posts/${createdPostId}`)
        .send({ title: 'Título Actualizado E2E' })
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Título Actualizado E2E');
          expect(res.body.id).toBe(createdPostId);
        });
    });

    it('debe actualizar contenido y recalcular caracteres', () => {
      return request(app.getHttpServer())
        .patch(`/posts/${createdPostId}`)
        .send({ content: 'Nuevo contenido más largo para verificar conteo de caracteres' })
        .expect(200)
        .expect((res) => {
          expect(res.body.characterCount).toBe(61); // ✅ Corregido: 61 caracteres
        });
    });
  });

  describe('POST /posts/:id/favorite', () => {
    it('debe agregar post a favoritos', () => {
      return request(app.getHttpServer())
        .post(`/posts/${createdPostId}/favorite`)
        .expect(200);
    });

    it('debe fallar al agregar duplicado', () => {
      return request(app.getHttpServer())
        .post(`/posts/${createdPostId}/favorite`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('ya está en tus favoritos');
        });
    });
  });

  describe('GET /posts/favorites', () => {
    it('debe listar posts favoritos', () => {
      return request(app.getHttpServer())
        .get('/posts/favorites')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.some((p) => p.id === createdPostId)).toBe(true);
        });
    });
  });

  describe('DELETE /posts/:id/favorite', () => {
    it('debe quitar post de favoritos', () => {
      return request(app.getHttpServer())
        .delete(`/posts/${createdPostId}/favorite`)
        .expect(204);
    });

    it('debe fallar al quitar favorito inexistente', () => {
      return request(app.getHttpServer())
        .delete(`/posts/${createdPostId}/favorite`)
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no está en tus favoritos');
        });
    });
  });

  describe('DELETE /posts/:id', () => {
    it('debe eliminar post (soft delete)', () => {
      return request(app.getHttpServer())
        .delete(`/posts/${createdPostId}`)
        .expect(204);
    });

    it('post eliminado no debe aparecer en listado', () => {
      return request(app.getHttpServer())
        .get('/posts')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((p) => p.id !== createdPostId)).toBe(true);
        });
    });
  });
});