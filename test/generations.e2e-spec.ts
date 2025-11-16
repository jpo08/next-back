import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { GeminiService } from '../src/common/services/gemini.service';

describe('GenerationsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdGenerationId: string;
  let createdTemplateId: string;
  const userId: string = '123e4567-e89b-12d3-a456-426614174000';
  const roleId: string = '223e4567-e89b-12d3-a456-426614174001';
  const categoryId: string = '323e4567-e89b-12d3-a456-426614174002';

  // ✅ Middleware para simular usuario autenticado
  const mockUserMiddleware = (req, res, next) => {
    req.user = { id: userId, email: 'test@test.com', role: 'user' };
    next();
  };

  // Mock de GeminiService
  const mockGeminiService = {
    generateContent: jest.fn().mockResolvedValue({
      content: 'Contenido generado por IA de prueba para testing',
      tokensUsed: 150,
      responseTime: 1200,
      model: 'gemini-1.5-flash',
    }),
    generateFromTemplate: jest.fn().mockResolvedValue({
      content: 'Contenido generado con plantilla de prueba',
      tokensUsed: 180,
      responseTime: 1400,
      model: 'gemini-1.5-flash',
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideProvider(GeminiService)
      .useValue(mockGeminiService)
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

    // Seed: User
    await dataSource.manager.query(
      `INSERT INTO "user" (id, email, name, password_hash, role_id) 
       VALUES ($1, 'test@test.com', 'Test User', 'hashed_password', $2)`,
      [userId, roleId],
    );

    // Seed: Category
    await dataSource.manager.query(
      `INSERT INTO category (id, name) 
       VALUES ($1, 'Tecnología')`,
      [categoryId],
    );

    // Seed: Template
    const templateResult = await dataSource.manager.query(
      `INSERT INTO template (id, name, prompt, user_id, category_id, is_active, usage_count) 
       VALUES (gen_random_uuid(), 'Plantilla Test', 'Genera un post sobre [TEMA]', $1, $2, true, 0)
       RETURNING id`,
      [userId, categoryId],
    );
    createdTemplateId = templateResult[0].id;
  });

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.manager.query(`DELETE FROM generation`);
      await dataSource.manager.query(`DELETE FROM template`);
      await dataSource.manager.query(`DELETE FROM category`);
      await dataSource.manager.query(`DELETE FROM "user"`);
      await dataSource.manager.query(`DELETE FROM role`);
      await dataSource.destroy();
    }
    await app.close();
  });

  describe('POST /generations', () => {
    it('debe crear generación con prompt directo', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'Escribe un post sobre inteligencia artificial en la educación',
          platform: 'Twitter',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.prompt).toBe('Escribe un post sobre inteligencia artificial en la educación');
          expect(res.body.result).toBe('Contenido generado por IA de prueba para testing');
          expect(res.body.platform).toBe('Twitter');
          expect(res.body.model).toBe('gemini-1.5-flash');
          expect(res.body.tokensUsed).toBe(150);
          expect(res.body.responseTime).toBe(1200);
          expect(mockGeminiService.generateContent).toHaveBeenCalledWith(
            'Escribe un post sobre inteligencia artificial en la educación',
            'Twitter',
          );
          createdGenerationId = res.body.id;
        });
    });

    it('debe crear generación con plantilla', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'blockchain',
          platform: 'LinkedIn',
          templateId: createdTemplateId,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.result).toBe('Contenido generado con plantilla de prueba');
          expect(res.body.tokensUsed).toBe(180);
          expect(mockGeminiService.generateFromTemplate).toHaveBeenCalled();
        });
    });

    it('debe fallar con prompt muy corto', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'Corto',
          platform: 'Twitter',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('prompt debe tener al menos 10 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con prompt muy largo', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'A'.repeat(2001),
          platform: 'Twitter',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('prompt no puede exceder 2000 caracteres'),
            ]),
          );
        });
    });

    it('debe fallar con templateId inválido', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'Prompt válido de prueba',
          templateId: 'invalid-uuid',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('templateId debe ser un UUID válido'),
            ]),
          );
        });
    });

    it('debe fallar con plantilla inexistente', () => {
      return request(app.getHttpServer())
        .post('/generations')
        .send({
          prompt: 'Prompt válido de prueba para testing',
          templateId: '123e4567-e89b-12d3-a456-426614174999',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.statusCode).toBe(400);
        });
    });
  });

  describe('GET /generations', () => {
    it('debe listar generaciones del usuario', () => {
      return request(app.getHttpServer())
        .get('/generations')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          if (res.body.length > 0) {
            expect(res.body[0]).toHaveProperty('id');
            expect(res.body[0]).toHaveProperty('prompt');
            expect(res.body[0]).toHaveProperty('result');
            expect(res.body[0]).toHaveProperty('user');
          }
        });
    });

    it('debe filtrar por plataforma', () => {
      return request(app.getHttpServer())
        .get('/generations?platform=Twitter')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((g) => g.platform === 'Twitter')).toBe(true);
        });
    });

    it('debe filtrar por modelo', () => {
      return request(app.getHttpServer())
        .get('/generations?model=gemini-1.5-flash')
        .expect(200)
        .expect((res) => {
          expect(res.body.every((g) => g.model === 'gemini-1.5-flash')).toBe(true);
        });
    });

    it('debe buscar en prompt y resultado', () => {
      return request(app.getHttpServer())
        .get('/generations?search=inteligencia')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('GET /generations/stats', () => {
    it('debe obtener estadísticas del usuario', () => {
      return request(app.getHttpServer())
        .get('/generations/stats')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('totalGenerations');
          expect(res.body).toHaveProperty('totalTokens');
          expect(res.body).toHaveProperty('avgResponseTime');
          expect(res.body).toHaveProperty('platformStats');
          expect(res.body).toHaveProperty('generationsLinkedToPosts');
          expect(res.body.totalGenerations).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /generations/:id', () => {
    it('debe obtener generación por ID', () => {
      return request(app.getHttpServer())
        .get(`/generations/${createdGenerationId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(createdGenerationId);
          expect(res.body).toHaveProperty('user');
          expect(res.body).toHaveProperty('prompt');
        });
    });

    it('debe fallar con UUID inválido', () => {
      return request(app.getHttpServer())
        .get('/generations/invalid-uuid')
        .expect(400);
    });

    it('debe fallar con generación inexistente', () => {
      return request(app.getHttpServer())
        .get('/generations/123e4567-e89b-12d3-a456-426614174999')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('no encontrada');
        });
    });
  });

  describe('POST /generations/:id/link-post/:postId', () => {
    let postId: string;

    beforeAll(async () => {
      await dataSource.manager.query(
        `INSERT INTO platform (name) VALUES ('Twitter') ON CONFLICT DO NOTHING`,
      );

      const postResult = await dataSource.manager.query(
        `INSERT INTO post (id, title, content, status, character_count, user_id) 
         VALUES (gen_random_uuid(), 'Post Test', 'Contenido test', 'draft', 50, $1)
         RETURNING id`,
        [userId],
      );
      postId = postResult[0].id;
    });

    it('debe vincular generación a post', () => {
      return request(app.getHttpServer())
        .post(`/generations/${createdGenerationId}/link-post/${postId}`)
        .expect(201)
        .expect((res) => {
          expect(res.body.post).toBeDefined();
        });
    });

    it('debe fallar al vincular generación ya vinculada', () => {
      return request(app.getHttpServer())
        .post(`/generations/${createdGenerationId}/link-post/${postId}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('ya está vinculada');
        });
    });
  });

  describe('DELETE /generations/:id', () => {
    it('debe eliminar generación', () => {
      return request(app.getHttpServer())
        .delete(`/generations/${createdGenerationId}`)
        .expect(204);
    });

    it('generación eliminada no debe existir', () => {
      return request(app.getHttpServer())
        .get(`/generations/${createdGenerationId}`)
        .expect(404);
    });
  });

  describe('GET /generations/all [ADMIN]', () => {
    it('debe listar todas las generaciones (admin)', () => {
      return request(app.getHttpServer())
        .get('/generations/all')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });
});