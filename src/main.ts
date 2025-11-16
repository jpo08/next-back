import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  console.log('🔍 DATABASE_PASSWORD:', process.env.DATABASE_PASSWORD); // ✅ TEMPORAL
  console.log('🔍 DATABASE_HOST:', process.env.DATABASE_HOST);

  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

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
  
  const port = process.env.PORT ?? 3000;
  console.log(`🚀 App running: http://localhost:${port}`);
  console.log(`📚 Swagger UI: http://localhost:${port}/docs`);
}
bootstrap();
