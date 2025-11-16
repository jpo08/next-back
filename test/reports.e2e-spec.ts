import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('ReportsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const userId: string = '123e4567-e89b-12d3-a456-426614174000';
  const adminId: string = '123e4567-e89b-12d3-a456-426614174111';
  const userRoleId: string = '223e4567-e89b-12d3-a456-426614174001';
  const adminRoleId: string = '223e4567-e89b-12d3-a456-426614174002';
  let createdUserReportId: string;
  let createdPostReportId: string;

  // Simula usuario autenticado (role por defecto user) y permite override para admin
  const mockAuthMiddleware = (req, res, next) => {
    // Por defecto user
    req.user = { id: userId, email: 'user@test.com', role: 'user' };
    // Para rutas admin podemos cambiar el role con header X-Role
    if (req.headers['x-role'] === 'admin') {
      req.user = { id: adminId, email: 'admin@test.com', role: 'admin' };
    }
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

    app.use(mockAuthMiddleware);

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

    // Seed roles
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) VALUES ($1, 'user', 'Usuario') ON CONFLICT (id) DO NOTHING`,
      [userRoleId],
    );
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) VALUES ($1, 'admin', 'Administrador') ON CONFLICT (id) DO NOTHING`,
      [adminRoleId],
    );

    // Seed users
    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) VALUES ($1, 'user@test.com', 'User', 'hashed_password', $3), ($2, 'admin@test.com', 'Admin', 'hashed_password', $4) ON CONFLICT (id) DO NOTHING`,
      [userId, adminId, userRoleId, adminRoleId],
    );

    // Seed post requerido para reportar POST
    await dataSource.manager.query(
      `INSERT INTO platform (name) VALUES ('Twitter') ON CONFLICT (name) DO NOTHING`,
    );
    await dataSource.manager.query(
      `INSERT INTO category (id, name) VALUES ('323e4567-e89b-12d3-a456-426614174002', 'Tecnología') ON CONFLICT (id) DO NOTHING`,
    );
    const postRes = await dataSource.manager.query(
      `INSERT INTO post (id, title, content, status, user_id, category_id, character_count) VALUES ('423e4567-e89b-12d3-a456-426614174003', 'Post Reportable', 'Contenido para reportar', 'draft', $1, '323e4567-e89b-12d3-a456-426614174002', 22) RETURNING id`,
      [userId],
    );
    // postRes no se usa explícitamente, solo aseguramos existencia del post
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.manager.query(`DELETE FROM report`);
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

  describe('POST /reports', () => {
    it('debe crear reporte contra USER', () => {
      return request(app.getHttpServer())
        .post('/reports')
        .send({ reportableType: 'USER', reportableId: adminId, reason: 'Abuso' })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.reportableType).toBe('USER');
          expect(res.body.reportableId).toBe(adminId);
          expect(res.body.reason).toBe('Abuso');
          createdUserReportId = res.body.id;
        });
    });

    it('debe crear reporte contra POST', () => {
      return request(app.getHttpServer())
        .post('/reports')
        .send({ reportableType: 'POST', reportableId: '423e4567-e89b-12d3-a456-426614174003', reason: 'Spam' })
        .expect(201)
        .expect((res) => {
          expect(res.body.reportableType).toBe('POST');
          createdPostReportId = res.body.id;
        });
    });

    it('debe fallar con tipo inválido', () => {
      return request(app.getHttpServer())
        .post('/reports')
        .send({ reportableType: 'INVALID', reportableId: userId, reason: 'Motivo' })
        .expect(400);
    });

    it('debe fallar con reason vacío', () => {
      return request(app.getHttpServer())
        .post('/reports')
        .send({ reportableType: 'USER', reportableId: adminId, reason: '' })
        .expect(400);
    });
  });

  describe('GET /reports/me', () => {
    it('debe listar mis reportes (usuario)', () => {
      return request(app.getHttpServer())
        .get('/reports/me')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThanOrEqual(1);
          expect(res.body.every((r) => r.userReporter === userId)).toBe(true);
        });
    });
  });

  describe('GET /reports [ADMIN]', () => {
    it('debe listar todos los reportes (admin)', () => {
      return request(app.getHttpServer())
        .get('/reports')
        .set('X-Role', 'admin')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThanOrEqual(2);
        });
    });

    it('debe filtrar por type=USER', () => {
      return request(app.getHttpServer())
        .get('/reports?type=USER')
        .set('X-Role', 'admin')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((r) => r.reportableType === 'USER')).toBe(true);
        });
    });

    it('debe filtrar por reportableId', () => {
      return request(app.getHttpServer())
        .get(`/reports?reportableId=${adminId}`)
        .set('X-Role', 'admin')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((r) => r.reportableId === adminId)).toBe(true);
        });
    });

    it('debe filtrar por rango de fechas', () => {
      const from = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const to = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      return request(app.getHttpServer())
        .get(`/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
        .set('X-Role', 'admin')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('debe buscar por texto en reason', () => {
      return request(app.getHttpServer())
        .get('/reports?search=spam')
        .set('X-Role', 'admin')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((r) => r.reason.toLowerCase().includes('spam'))).toBe(true);
        });
    });
  });

  describe('DELETE /reports/:id [ADMIN]', () => {
    it('debe eliminar un reporte', () => {
      return request(app.getHttpServer())
        .delete(`/reports/${createdUserReportId}`)
        .set('X-Role', 'admin')
        .expect(200);
    });

    it('debe fallar al eliminar inexistente', () => {
      return request(app.getHttpServer())
        .delete('/reports/123e4567-e89b-12d3-a456-426614174999')
        .set('X-Role', 'admin')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('Reporte no encontrado');
        });
    });
  });
});


