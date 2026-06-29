import { Module, ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import envConfig from './config/env.config';
import { AuthModule } from './auth/auth.module';
import { NotesModule } from './notes/notes.module';
import { User } from './entities/user.entity';
import { Note } from './entities/note.entity';
import { RefreshToken } from './entities/refresh-token.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [envConfig],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('env.db.host'),
        port: config.get<number>('env.db.port'),
        username: config.get<string>('env.db.username'),
        password: config.get<string>('env.db.password'),
        database: config.get<string>('env.db.database'),
        entities: [User, Note, RefreshToken],
        synchronize: config.get<string>('env.app.nodeEnv') === 'development',
      }),
    }),
    AuthModule,
    NotesModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
        }),
    },
  ],
})
export class AppModule {}
