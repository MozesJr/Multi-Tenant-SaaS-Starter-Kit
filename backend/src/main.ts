import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // ─────────────────────────────────────────
    // API Versioning — /api/v1/...
    // ─────────────────────────────────────────
    app.setGlobalPrefix('api');
    app.enableVersioning({
        type: VersioningType.URI,
        defaultVersion: '1',
    });

    // ─────────────────────────────────────────
    // Global Validation Pipe
    // ─────────────────────────────────────────
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            forbidNonWhitelisted: true,
            transformOptions: { enableImplicitConversion: true },
        }),
    );

    // ─────────────────────────────────────────
    // Global Guard — JWT auth (use @Public() to bypass)
    // ─────────────────────────────────────────
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector));

    // ─────────────────────────────────────────
    // Global Filters & Interceptors — standard response format
    // ─────────────────────────────────────────
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());

    // ─────────────────────────────────────────
    // CORS
    // ─────────────────────────────────────────
    app.enableCors({
        origin: process.env.FRONTEND_URL ?? 'http://localhost:9000',
        credentials: true,
    });

    // ─────────────────────────────────────────
    // Swagger Docs
    // ─────────────────────────────────────────
    const config = new DocumentBuilder()
        .setTitle('SaaS Starter API')
        .setDescription('Multi-tenant SaaS Starter Kit API Documentation')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    const port = process.env.PORT ?? 3000;
    await app.listen(port);
    console.log(`🚀 Server running on http://localhost:${port}/api/v1`);
    console.log(`📚 Swagger docs on http://localhost:${port}/api/docs`);
}

bootstrap();