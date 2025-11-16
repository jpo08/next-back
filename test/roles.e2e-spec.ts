import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';

describe('RolesController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdRoleId: string;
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
      await dataSource.manager.query(`DELETE FROM "user" WHERE id = $1`, [adminUserId]);
      await dataSource.manager.query(`DELETE FROM role WHERE name NOT IN ('admin', 'user')`);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /roles', () => {
    it('debe crear rol exitosamente', () => {
      return request(app.getHttpServer())
        .post('/roles')
        .send({
          name: 'moderator',
          description: 'Usuario con permisos de moderación',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('moderator');
          expect(res.body.description).toBe('Usuario con permisos de moderación');
          expect(res.body).toHaveProperty('createdAt');
          createdRoleId = res.body.id;
        });
    });

    it('debe crear rol sin descripción', () => {
      return request(app.getHttpServer())
        .post('/roles')
        .send({ name: 'editor' })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('editor');
          expect(res.body.description).toBeNull();
        });
    });

    it('debe fallar con nombre vacío', () => {
      return request(app.getHttpServer())
        .post('/roles')
        .send({ name: '' })
        .expect(400);
    });

    it('debe fallar con nombre muy largo', () => {
      return request(app.getHttpServer())
        .post('/roles')
        .send({ name: 'A'.repeat(101) })
        .expect(400);
    });

    it('debe fallar con nombre duplicado', () => {
      return request(app.getHttpServer())
        .post('/roles')
        .send({ name: 'moderator' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe un rol con ese nombre');
        });
    });
  });

  describe('GET /roles', () => {
    it('debe listar todos los roles', () => {
      return request(app.getHttpServer())
        .get('/roles')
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

  describe('GET /roles/count', () => {
    it('debe obtener total de roles', () => {
      return request(app.getHttpServer())
        .get('/roles/count')
        .expect(200)
        .expect((res) => {
          const count = parseInt(res.text, 10);
          expect(typeof count).toBe('number');
          expect(count).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /roles/:id', () => {
    it('debe obtener rol por ID', () => {
      return request(app.getHttpServer())
        .get(`/roles/${createdRoleId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdRoleId);
          expect(res.body.name).toBe('moderator');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/roles/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con rol inexistente', () => {
      return request(app.getHttpServer())
        .get('/roles/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrado');
        });
    });
  });

  describe('PATCH /roles/:id', () => {
    it('debe actualizar nombre de rol', () => {
      return request(app.getHttpServer())
        .patch(`/roles/${createdRoleId}`)
        .send({ name: 'super_moderator' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('super_moderator');
          expect(res.body.id).toBe(createdRoleId);
        });
    });

    it('debe actualizar descripción', () => {
      return request(app.getHttpServer())
        .patch(`/roles/${createdRoleId}`)
        .send({ description: 'Moderador con permisos extendidos' })
        .expect(200)
        .expect((res) => {
          expect(res.body.description).toBe('Moderador con permisos extendidos');
        });
    });

    it('debe actualizar múltiples campos', () => {
      return request(app.getHttpServer())
        .patch(`/roles/${createdRoleId}`)
        .send({
          name: 'chief_moderator',
          description: 'Jefe de moderadores',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('chief_moderator');
          expect(res.body.description).toBe('Jefe de moderadores');
        });
    });

    it('debe fallar al actualizar con nombre duplicado', () => {
      return request(app.getHttpServer())
        .patch(`/roles/${createdRoleId}`)
        .send({ name: 'editor' })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Ya existe un rol con ese nombre');
        });
    });
  });

  describe('DELETE /roles/:id', () => {
    let roleToDelete: string;

    beforeAll(async () => {
      const result = await request(app.getHttpServer())
        .post('/roles')
        .send({ name: 'temp_role' })
        .expect(201);

      roleToDelete = result.body.id;
    });

    it('debe eliminar rol', () => {
      return request(app.getHttpServer())
        .delete(`/roles/${roleToDelete}`)
        .expect(204);
    });

    it('rol eliminado no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/roles/${roleToDelete}`)
        .expect(404);
    });

    it('debe fallar al eliminar rol del sistema (admin)', () => {
      return request(app.getHttpServer())
        .delete(`/roles/${adminRoleId}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('No se puede eliminar un rol del sistema');
        });
    });

    it('debe fallar al eliminar rol inexistente', () => {
      return request(app.getHttpServer())
        .delete('/roles/123e4567-e89b-12d3-a456-426614174999')
        .expect(404);
    });
  });
});