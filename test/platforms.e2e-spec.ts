import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('PlatformsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const adminUserId: string = '123e4567-e89b-12d3-a456-426614174000';
  const adminRoleId: string = '223e4567-e89b-12d3-a456-426614174001';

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

    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) 
       VALUES ($1, 'admin', 'Administrador del sistema')
       ON CONFLICT (id) DO NOTHING`,
      [adminRoleId],
    );

    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) 
       VALUES ($1, 'admin@test.com', 'Admin User', 'hashed_password', $2)
       ON CONFLICT (id) DO NOTHING`,
      [adminUserId, adminRoleId],
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.manager.query(`DELETE FROM post_platform`);
      await dataSource.manager.query(`DELETE FROM platform`);
      await dataSource.manager.query(`DELETE FROM "user" WHERE id = $1`, [adminUserId]);
      await dataSource.manager.query(`DELETE FROM role WHERE id = $1`, [adminRoleId]);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /platforms', () => {
    it('debe crear plataforma exitosamente', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'Instagram' })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('Instagram');
        });
    });

    it('debe crear plataforma con espacios', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'X Twitter' })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('X Twitter');
        });
    });

    it('debe fallar con nombre muy corto', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'A' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('nombre debe tener al menos 2 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con nombre muy largo', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'A'.repeat(101) })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('nombre no puede exceder 100 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con caracteres especiales', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'Instagram@#$' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('solo puede contener letras, números y espacios'),
            ]),
          );
        });
    });

    it('debe fallar con nombre duplicado', () => {
      return request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'Instagram' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe una plataforma con ese nombre');
        });
    });
  });

  describe('GET /platforms', () => {
    it('debe listar todas las plataformas', () => {
      return request(app.getHttpServer())
        .get('/platforms')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('name');
        });
    });

    it('debe ordenar por nombre alfabéticamente', () => {
      return request(app.getHttpServer())
        .get('/platforms')
        .expect(200)
        .expect((res) => {
          const names = res.body.map((p) => p.name);
          const sorted = [...names].sort();
          expect(names).toEqual(sorted);
        });
    });
  });

  describe('GET /platforms/count', () => {
    it('debe obtener total de plataformas', () => {
      return request(app.getHttpServer())
        .get('/platforms/count')
        .expect(200)
        .expect((res) => {
          const count = parseInt(res.text, 10);
          expect(typeof count).toBe('number');
          expect(count).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /platforms/:name', () => {
    it('debe obtener plataforma por nombre', () => {
      return request(app.getHttpServer())
        .get('/platforms/Instagram')
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Instagram');
        });
    });

    it('debe manejar nombres con espacios en URL', () => {
      return request(app.getHttpServer())
        .get('/platforms/X%20Twitter')
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('X Twitter');
        });
    });

    it('debe fallar con plataforma inexistente', () => {
      return request(app.getHttpServer())
        .get('/platforms/Inexistente')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrada');
        });
    });
  });

  describe('PATCH /platforms/:name', () => {
    it('debe actualizar nombre de plataforma', () => {
      return request(app.getHttpServer())
        .patch('/platforms/X%20Twitter')
        .send({ name: 'Twitter X' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Twitter X');
        });
    });

    it('debe fallar al actualizar con nombre duplicado', () => {
      return request(app.getHttpServer())
        .patch('/platforms/Twitter%20X')
        .send({ name: 'Instagram' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe una plataforma con ese nombre');
        });
    });

    it('debe fallar con plataforma inexistente', () => {
      return request(app.getHttpServer())
        .patch('/platforms/Inexistente')
        .send({ name: 'Nuevo Nombre' })
        .expect(404);
    });
  });

  describe('DELETE /platforms/:name', () => {
    let platformToDelete: string;

    beforeAll(async () => {
      const result = await request(app.getHttpServer())
        .post('/platforms')
        .send({ name: 'LinkedIn' })
        .expect(201);

      platformToDelete = result.body.name;
    });

    it('debe eliminar plataforma', () => {
      return request(app.getHttpServer())
        .delete(`/platforms/${platformToDelete}`)
        .expect(204);
    });

    it('plataforma eliminada no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/platforms/${platformToDelete}`)
        .expect(404);
    });

    it('debe fallar al eliminar plataforma inexistente', () => {
      return request(app.getHttpServer())
        .delete('/platforms/Inexistente')
        .expect(404);
    });
  });
});