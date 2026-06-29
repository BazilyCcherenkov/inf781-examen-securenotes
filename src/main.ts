import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: process.env.NODE_ENV === 'production' ? process.env.CORS_ORIGIN : true,
    credentials: true,
  });

  const port = Number(process.env.APP_PORT) || 3000;
  await app.listen(port);
  console.log(`SecureNotes API running on http://localhost:${port}`);
}
bootstrap();
