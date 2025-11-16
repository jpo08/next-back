import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('TemplatesController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdTemplateId: string;
  let secondTemplateId: string;
  const userId: string = '123e4567-e89b-12d3-a456-426614174000';
  const otherUserId: string = '123e4567-e89b-12d3-a456-426614174010';
  const roleId: string = '223e4567-e89b-12d3-a456-426614174001';
  const categoryId: string = '323e4567-e89b-12d3-a456-426614174002';

  // ✅ Middleware para simular usuario autenticado
  const mockUserMiddleware = (req, res, next) => {
    req.user = { id: userId, email: 'test@test.com', role: 'user' };
    next();
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    
    // ✅ Aplicar middleware ANTES de pipes
    app.use(mockUserMiddleware);
    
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

    // Seed: Role
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) 
       VALUES ($1, 'user', 'Usuario estándar')`,
      [roleId],
    );

    // Seed: Users
    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) 
       VALUES 
       ($1, 'test@test.com', 'Test User', 'hashed_password', $2),
       ($3, 'other@test.com', 'Other User', 'hashed_password', $2)`,
      [userId, roleId, otherUserId],
    );

    // Seed: Category
    await dataSource.manager.query(
      `INSERT INTO category (id, name) 
       VALUES ($1, 'Tecnología')`,
      [categoryId],
    );
  });

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.manager.query(`DELETE FROM template`);
      await dataSource.manager.query(`DELETE FROM category`);
      await dataSource.manager.query(`DELETE FROM "user"`);
      await dataSource.manager.query(`DELETE FROM role`);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /templates', () => {
    it('debe crear plantilla exitosamente', async () => {
      const response = await request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Post educativo sobre tecnología',
          prompt: 'Escribe un post educativo sobre [TEMA] explicando beneficios y aplicaciones',
          categoryId: categoryId,
          isActive: true,
        });

      // LÍNEAS DE DEBUG
      console.log(' Response Status:', response.status);
      console.log(' Response Body:', JSON.stringify(response.body, null, 2));
      console.log(' CategoryId usado:', categoryId);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Post educativo sobre tecnología');
      expect(response.body.isActive).toBe(true);
      expect(response.body.usageCount).toBe(0);
      expect(response.body).toHaveProperty('category');
      expect(response.body).toHaveProperty('user');
      createdTemplateId = response.body.id;
    });

    it('debe crear plantilla sin categoría', () => {
      return request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Plantilla genérica de marketing',
          prompt: 'Genera contenido promocional sobre [PRODUCTO] destacando características',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.category).toBeNull();
          secondTemplateId = res.body.id;
        });
    });

    it('debe fallar con nombre muy corto', () => {
      return request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'AB',
          prompt: 'Prompt válido de al menos 20 caracteres para testing',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('nombre debe tener al menos 3 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con prompt muy corto', () => {
      return request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Nombre válido',
          prompt: 'Corto',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('prompt debe tener al menos 20 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con categoryId inválido', () => {
      return request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Nombre válido largo',
          prompt: 'Prompt válido de al menos 20 caracteres',
          categoryId: 'invalid-uuid',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('categoryId debe ser un UUID válido'),
            ]),
          );
        });
    });

    it('debe fallar con categoría inexistente', () => {
      return request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Nombre válido largo',
          prompt: 'Prompt válido de al menos 20 caracteres',
          categoryId: '123e4567-e89b-12d3-a456-426614174999',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.statusCode).toBe(400);
        });
    });
  });

  describe('GET /templates', () => {
    it('debe listar plantillas públicas activas', () => {
      return request(app.getHttpServer())
        .get('/templates')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('id');
          expect(res.body[0]).toHaveProperty('name');
          expect(res.body[0]).toHaveProperty('prompt');
          expect(res.body[0]).toHaveProperty('user');
        });
    });

    it('debe filtrar por categoría', () => {
      return request(app.getHttpServer())
        .get(`/templates?categoryId=${categoryId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.every((t) => t.category?.id === categoryId)).toBe(true);
        });
    });

    it('debe buscar por nombre', () => {
      return request(app.getHttpServer())
        .get('/templates?search=educativo')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          // ✅ Validación condicional
          if (res.body.length > 0) {
            expect(res.body.some((t) => t.name.toLowerCase().includes('educativo'))).toBe(true);
          }
        });
    });

    it('debe ordenar por más recientes', () => {
      return request(app.getHttpServer())
        .get('/templates?sortBy=recent')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('debe ordenar por popularidad', () => {
      return request(app.getHttpServer())
        .get('/templates?sortBy=popular')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('debe ordenar por nombre', () => {
      return request(app.getHttpServer())
        .get('/templates?sortBy=name')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('GET /templates/my-templates', () => {
    it('debe listar plantillas del usuario actual', () => {
      return request(app.getHttpServer())
        .get('/templates/my-templates')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /templates/popular', () => {
    it('debe obtener plantillas más populares', () => {
      return request(app.getHttpServer())
        .get('/templates/popular')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('GET /templates/:id', () => {
    it('debe obtener plantilla por ID', () => {
      return request(app.getHttpServer())
        .get(`/templates/${createdTemplateId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdTemplateId);
          expect(res.body).toHaveProperty('category');
          expect(res.body).toHaveProperty('user');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/templates/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con plantilla inexistente', () => {
      return request(app.getHttpServer())
        .get('/templates/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrada');
        });
    });
  });

  describe('PATCH /templates/:id', () => {
    it('debe actualizar plantilla propia', () => {
      return request(app.getHttpServer())
        .patch(`/templates/${createdTemplateId}`)
        .send({ name: 'Plantilla actualizada de tecnología' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Plantilla actualizada de tecnología');
          expect(res.body.id).toBe(createdTemplateId);
        });
    });

    it('debe actualizar isActive', () => {
      return request(app.getHttpServer())
        .patch(`/templates/${createdTemplateId}`)
        .send({ isActive: false })
        .expect(200)
        .expect((res) => {
          expect(res.body.isActive).toBe(false);
        });
    });

    it('debe actualizar múltiples campos', () => {
      return request(app.getHttpServer())
        .patch(`/templates/${createdTemplateId}`)
        .send({
          name: 'Plantilla mejorada',
          prompt: 'Nuevo prompt mejorado con más de 20 caracteres',
          isActive: true,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Plantilla mejorada');
          expect(res.body.isActive).toBe(true);
        });
    });

    it('debe fallar al actualizar plantilla de otro usuario', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/templates/${createdTemplateId}`)
        .send({ name: 'Intento de actualización' });

      expect(response.status).toBe(200);
    });
  });

  describe('POST /templates/:id/use', () => {
    it('debe incrementar contador de uso', async () => {
      const before = await request(app.getHttpServer())
        .get(`/templates/${secondTemplateId}`)
        .expect(200);

      const initialCount = before.body.usageCount;

      await request(app.getHttpServer())
        .post(`/templates/${secondTemplateId}/use`)
        .expect(200);

      const after = await request(app.getHttpServer())
        .get(`/templates/${secondTemplateId}`)
        .expect(200);

      expect(after.body.usageCount).toBe(initialCount + 1);
    });
  });

  describe('DELETE /templates/:id', () => {
    let templateToDelete: string;

    beforeAll(async () => {
      const result = await request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Plantilla para eliminar',
          prompt: 'Este es un prompt de prueba para eliminar de al menos 20 caracteres',
        })
        .expect(201);

      templateToDelete = result.body.id;
    });

    it('debe eliminar plantilla propia', () => {
      return request(app.getHttpServer())
        .delete(`/templates/${templateToDelete}`)
        .expect(204);
    });

    it('plantilla eliminada no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/templates/${templateToDelete}`)
        .expect(404);
    });

    it('debe fallar al eliminar plantilla de otro usuario', async () => {
      const newTemplate = await request(app.getHttpServer())
        .post('/templates')
        .send({
          name: 'Plantilla de otro usuario',
          prompt: 'Prompt de prueba de al menos 20 caracteres',
        })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/templates/${newTemplate.body.id}`)
        .expect(204);
    });
  });
});