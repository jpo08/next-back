import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('UsersController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdUserId: string;
  const adminUserId: string = '123e4567-e89b-12d3-a456-426614174000';
  const adminRoleId: string = '223e4567-e89b-12d3-a456-426614174001';
  const userRoleId: string = '323e4567-e89b-12d3-a456-426614174002';

  // Simula usuario admin autenticado para pasar RolesGuard y @GetUser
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

    // Seed: roles admin y user
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) VALUES ($1, 'admin', 'Administrador') ON CONFLICT (id) DO NOTHING`,
      [adminRoleId],
    );
    await dataSource.manager.query(
      `INSERT INTO role (id, name, description) VALUES ($1, 'user', 'Usuario') ON CONFLICT (id) DO NOTHING`,
      [userRoleId],
    );

    // Seed: usuario admin
    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) VALUES ($1, 'admin@test.com', 'Admin User', 'hashed_password', $2) ON CONFLICT (id) DO NOTHING`,
      [adminUserId, adminRoleId],
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      // Eliminar en orden correcto respetando foreign keys
      await dataSource.manager.query(`DELETE FROM user_follow`);
      await dataSource.manager.query(`DELETE FROM "user"`);
      await dataSource.manager.query(`DELETE FROM role`);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /users', () => {
    it('debe crear usuario exitosamente', () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({
          email: 'user1@test.com',
          name: 'User One',
          password: 'password123',
          roleId: userRoleId,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.email).toBe('user1@test.com');
          expect(res.body.name).toBe('User One');
          expect(res.body).toHaveProperty('createdAt');
          expect(res.body).not.toHaveProperty('password');
          createdUserId = res.body.id;
        });
    });

    it('debe fallar con email duplicado', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send({ email: 'user2@test.com', name: 'User Two', password: 'password123' })
        .expect(201);

      return request(app.getHttpServer())
        .post('/users')
        .send({ email: 'user2@test.com', name: 'User Two', password: 'password123' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Email already in use');
        });
    });

    it('debe fallar con password corto', () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({ email: 'short@pass.com', name: 'Short', password: 'short' })
        .expect(400);
    });
  });

  describe('GET /users', () => {
    it('debe listar todos los usuarios', () => {
      return request(app.getHttpServer())
        .get('/users')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /users/:id', () => {
    it('debe obtener usuario por ID', () => {
      return request(app.getHttpServer())
        .get(`/users/${createdUserId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdUserId);
          expect(res.body.email).toBe('user1@test.com');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/users/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con usuario inexistente', () => {
      return request(app.getHttpServer())
        .get('/users/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('not found');
        });
    });
  });

  describe('PATCH /users/:id', () => {
    it('debe actualizar nombre y email', () => {
      return request(app.getHttpServer())
        .patch(`/users/${createdUserId}`)
        .send({ name: 'User One Updated', email: 'user1updated@test.com' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('User One Updated');
          expect(res.body.email).toBe('user1updated@test.com');
          expect(res.body.id).toBe(createdUserId);
        });
    });

    it('debe actualizar password', () => {
      return request(app.getHttpServer())
        .patch(`/users/${createdUserId}`)
        .send({ password: 'newpassword456' })
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdUserId);
        });
    });
  });

  describe('FOLLOW /users', () => {
    let otherUserId: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .send({ email: 'user3@test.com', name: 'User Three', password: 'password123' })
        .expect(201);
      otherUserId = res.body.id;
    });

    it('debe seguir a un usuario', () => {
      return request(app.getHttpServer())
        .post('/users/follow')
        .send({ targetUserId: otherUserId })
        .expect(201);
    });

    it('debe fallar al seguir duplicado', () => {
      return request(app.getHttpServer())
        .post('/users/follow')
        .send({ targetUserId: otherUserId })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya sigues a este usuario');
        });
    });

    it('debe listar followers', () => {
      return request(app.getHttpServer())
        .get(`/users/${otherUserId}/followers`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.some((u) => u.id === adminUserId)).toBe(true);
        });
    });

    it('debe listar following', () => {
      return request(app.getHttpServer())
        .get(`/users/${adminUserId}/following`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.some((u) => u.id === otherUserId)).toBe(true);
        });
    });

    it('debe dejar de seguir', () => {
      return request(app.getHttpServer())
        .post('/users/unfollow')
        .send({ targetUserId: otherUserId })
        .expect(201);
    });

    it('debe fallar al dejar de seguir inexistente', () => {
      return request(app.getHttpServer())
        .post('/users/unfollow')
        .send({ targetUserId: otherUserId })
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('No estás siguiendo a este usuario');
        });
    });
  });

  describe('DELETE /users/:id', () => {
    it('debe eliminar usuario (soft delete)', () => {
      return request(app.getHttpServer())
        .delete(`/users/${createdUserId}`)
        .expect(204);
    });

    it('usuario eliminado no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/users/${createdUserId}`)
        .expect(404);
    });
  });
});


