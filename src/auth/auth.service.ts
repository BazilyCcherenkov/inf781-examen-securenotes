import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../entities/user.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto, userAgent?: string) {
    const existing = await this.userRepository.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await argon2.hash(dto.password);
    const user = this.userRepository.create({
      email: dto.email,
      password: hashedPassword,
    });
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user);
    await this.persistRefreshToken(user.id, tokens.refreshToken, tokens.sessionId, userAgent);

    return {
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      ...tokens,
    };
  }

  async login(dto: LoginDto, userAgent?: string) {
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await argon2.verify(user.password, dto.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);
    await this.persistRefreshToken(user.id, tokens.refreshToken, tokens.sessionId, userAgent);

    return {
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      ...tokens,
    };
  }

  async refreshTokens(userId: string, oldSessionId: string, userAgent?: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const oldSession = await this.refreshTokenRepository.findOne({
      where: { id: oldSessionId, userId, revoked: false },
    });

    if (!oldSession) {
      await this.revokeAllUserSessions(userId);
      throw new ForbiddenException('Session revoked or invalid — possible token reuse detected');
    }

    if (oldSession.expiresAt < new Date()) {
      throw new ForbiddenException('Refresh token expired');
    }

    const tokens = await this.generateTokens(user);
    await this.persistRefreshToken(user.id, tokens.refreshToken, tokens.sessionId, userAgent);

    oldSession.revoked = true;
    await this.refreshTokenRepository.save(oldSession);

    return {
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      ...tokens,
    };
  }

  async logout(userId: string, sessionId: string) {
    const session = await this.refreshTokenRepository.findOne({
      where: { id: sessionId, userId, revoked: false },
    });

    if (session) {
      session.revoked = true;
      await this.refreshTokenRepository.save(session);
    }
  }

  async getMe(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return { id: user.id, email: user.email, createdAt: user.createdAt };
  }

  async listSessions(userId: string) {
    await this.cleanExpiredSessions(userId);

    const sessions = await this.refreshTokenRepository.find({
      where: { userId, revoked: false },
      order: { createdAt: 'DESC' },
    });

    return sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    }));
  }

  private async generateTokens(user: User) {
    const accessSecret = this.configService.get<string>('env.jwt.accessSecret') as string;
    const refreshSecret = this.configService.get<string>('env.jwt.refreshSecret') as string;
    const accessExp = this.configService.get<string>('env.jwt.accessExpiration') as string;
    const refreshExp = this.configService.get<string>('env.jwt.refreshExpiration') as string;

    const accessToken = this.jwtService.sign(
      { sub: user.id, email: user.email, type: 'access' },
      { secret: accessSecret, expiresIn: accessExp } as any,
    );

    const sessionId = uuidv4();
    const refreshToken = this.jwtService.sign(
      { sub: user.id, email: user.email, type: 'refresh', sessionId },
      { secret: refreshSecret, expiresIn: refreshExp } as any,
    );

    return { accessToken, refreshToken, sessionId };
  }

  private async persistRefreshToken(
    userId: string,
    rawToken: string,
    sessionId: string,
    userAgent?: string,
  ) {
    const hashedToken = await argon2.hash(rawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshTokenRepository.save({
      id: sessionId,
      userId,
      hashedToken,
      userAgent: userAgent ?? null,
      expiresAt,
    } as unknown as RefreshToken);
  }

  private async revokeAllUserSessions(userId: string) {
    await this.refreshTokenRepository.update(
      { userId, revoked: false },
      { revoked: true },
    );
  }

  private async cleanExpiredSessions(userId: string) {
    await this.refreshTokenRepository.delete({
      userId,
      expiresAt: LessThan(new Date()),
    });
  }
}
