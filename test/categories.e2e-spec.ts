import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('CategoriesController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdCategoryId: string;
  const adminUserId: string = '123e4567-e89b-12d3-a456-426614174000';
  const adminRoleId: string = '223e4567-e89b-12d3-a456-426614174001';

  // Middleware para simular usuario admin autenticado
  const mockAdminMiddleware = (req, res, next) => {
    req.user = { id: adminUserId, email: 'admin@test.com', role: 'admin' };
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
    
    app.use(mockAdminMiddleware);
    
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

    // Seed: Role admin
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) 
       VALUES ($1, 'admin', 'Administrador del sistema')
       ON CONFLICT (id) DO NOTHING`,
      [adminRoleId],
    );

    // Seed: Admin user
    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) 
       VALUES ($1, 'admin@test.com', 'Admin User', 'hashed_password', $2)
       ON CONFLICT (id) DO NOTHING`,
      [adminUserId, adminRoleId],
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.manager.query(`DELETE FROM template`);
      await dataSource.manager.query(`DELETE FROM category`);
      await dataSource.manager.query(`DELETE FROM "user" WHERE id = $1`, [adminUserId]);
      await dataSource.manager.query(`DELETE FROM role WHERE id = $1`, [adminRoleId]);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /categories', () => {
    it('debe crear categoría exitosamente', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'Tecnología',
          description: 'Categoría para contenido tecnológico',
          color: '#3B82F6',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('Tecnología');
          expect(res.body.description).toBe('Categoría para contenido tecnológico');
          expect(res.body.color).toBe('#3B82F6');
          expect(res.body).toHaveProperty('createdAt');
          createdCategoryId = res.body.id;
        });
    });

    it('debe crear categoría sin campos opcionales', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'Marketing',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('Marketing');
          expect(res.body.description).toBeNull();
          expect(res.body.color).toBeNull();
        });
    });

    it('debe fallar con nombre muy corto', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'AB',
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

    it('debe fallar con nombre muy largo', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'A'.repeat(51),
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('nombre no puede exceder 50 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con color inválido', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'Categoría Color',
          color: 'azul',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('color debe ser un código hexadecimal válido'),
            ]),
          );
        });
    });

    it('debe fallar con nombre duplicado', () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({
          name: 'Tecnología',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe una categoría con ese nombre');
        });
    });
  });

  describe('GET /categories', () => {
    it('debe listar todas las categorías', () => {
      return request(app.getHttpServer())
        .get('/categories')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('id');
          expect(res.body[0]).toHaveProperty('name');
          expect(res.body[0]).toHaveProperty('createdAt');
        });
    });
  });

  describe('GET /categories/count', () => {
    it('debe obtener total de categorías', () => {
      return request(app.getHttpServer())
        .get('/categories/count')
        .expect(200)
        .expect((res) => {
          const count = parseInt(res.text, 10); 
          expect(typeof count).toBe('number');
          expect(count).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /categories/:id', () => {
    it('debe obtener categoría por ID', () => {
      return request(app.getHttpServer())
        .get(`/categories/${createdCategoryId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdCategoryId);
          expect(res.body.name).toBe('Tecnología');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/categories/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con categoría inexistente', () => {
      return request(app.getHttpServer())
        .get('/categories/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrada');
        });
    });
  });

  describe('PATCH /categories/:id', () => {
    it('debe actualizar nombre de categoría', () => {
      return request(app.getHttpServer())
        .patch(`/categories/${createdCategoryId}`)
        .send({ name: 'Tecnología e Innovación' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Tecnología e Innovación');
          expect(res.body.id).toBe(createdCategoryId);
        });
    });

    it('debe actualizar descripción', () => {
      return request(app.getHttpServer())
        .patch(`/categories/${createdCategoryId}`)
        .send({ description: 'Nueva descripción actualizada' })
        .expect(200)
        .expect((res) => {
          expect(res.body.description).toBe('Nueva descripción actualizada');
        });
    });

    it('debe actualizar color', () => {
      return request(app.getHttpServer())
        .patch(`/categories/${createdCategoryId}`)
        .send({ color: '#10B981' })
        .expect(200)
        .expect((res) => {
          expect(res.body.color).toBe('#10B981');
        });
    });

    it('debe actualizar múltiples campos', () => {
      return request(app.getHttpServer())
        .patch(`/categories/${createdCategoryId}`)
        .send({
          name: 'Tech & Innovation',
          description: 'Categoría completa',
          color: '#EF4444',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Tech & Innovation');
          expect(res.body.description).toBe('Categoría completa');
          expect(res.body.color).toBe('#EF4444');
        });
    });

    it('debe fallar al actualizar con nombre duplicado', async () => {
      // Crear segunda categoría
      await request(app.getHttpServer())
        .post('/categories')
        .send({ name: 'Educación' })
        .expect(201);

      // Intentar actualizar con nombre existente
      return request(app.getHttpServer())
        .patch(`/categories/${createdCategoryId}`)
        .send({ name: 'Educación' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe una categoría con ese nombre');
        });
    });
  });

  describe('DELETE /categories/:id', () => {
    let categoryToDelete: string;

    beforeAll(async () => {
      const result = await request(app.getHttpServer())
        .post('/categories')
        .send({ name: 'Categoría para eliminar' })
        .expect(201);

      categoryToDelete = result.body.id;
    });

    it('debe eliminar categoría', () => {
      return request(app.getHttpServer())
        .delete(`/categories/${categoryToDelete}`)
        .expect(204);
    });

    it('categoría eliminada no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/categories/${categoryToDelete}`)
        .expect(404);
    });

    it('debe fallar al eliminar categoría inexistente', () => {
      return request(app.getHttpServer())
        .delete('/categories/123e4567-e89b-12d3-a456-426614174999')
        .expect(404);
    });
  });
});