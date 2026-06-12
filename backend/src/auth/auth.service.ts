import {
    Injectable,
    ConflictException,
    UnauthorizedException,
    BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

export interface TokenPayload {
    sub: string;
    email: string;
    global_role: string;
}

export interface AuthTokens {
    access_token: string;
    refresh_token: string;
}

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    // ─────────────────────────────────────────
    // Register
    // ─────────────────────────────────────────
    async register(dto: RegisterDto) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });

        if (existingUser) {
            throw new ConflictException('Email sudah terdaftar');
        }

        const password_hash = await bcrypt.hash(dto.password, 10);

        const user = await this.prisma.user.create({
            data: {
                email: dto.email,
                password_hash,
                full_name: dto.full_name,
            },
        });

        const tokens = await this.generateTokens({
            sub: user.id,
            email: user.email,
            global_role: user.global_role,
        });

        await this.storeRefreshToken(user.id, tokens.refresh_token);

        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }

    // ─────────────────────────────────────────
    // Login
    // ─────────────────────────────────────────
    async login(dto: LoginDto, userAgent?: string, ipAddress?: string) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });

        if (!user) {
            throw new UnauthorizedException('Email atau password salah');
        }

        if (!user.is_active) {
            throw new UnauthorizedException('Akun Anda telah dinonaktifkan');
        }

        const isPasswordValid = await bcrypt.compare(dto.password, user.password_hash);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Email atau password salah');
        }

        const tokens = await this.generateTokens({
            sub: user.id,
            email: user.email,
            global_role: user.global_role,
        });

        await this.storeRefreshToken(user.id, tokens.refresh_token, userAgent, ipAddress);

        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }

    // ─────────────────────────────────────────
    // Refresh Access Token
    // ─────────────────────────────────────────
    async refreshTokens(userId: string, refreshToken: string) {
        const tokenHash = this.hashToken(refreshToken);

        const storedToken = await this.prisma.refreshToken.findUnique({
            where: { token_hash: tokenHash },
        });

        if (!storedToken || storedToken.user_id !== userId) {
            throw new UnauthorizedException('Refresh token tidak valid');
        }

        if (storedToken.revoked_at) {
            throw new UnauthorizedException('Refresh token sudah di-revoke');
        }

        if (storedToken.expires_at < new Date()) {
            throw new UnauthorizedException('Refresh token sudah expired');
        }

        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user || !user.is_active) {
            throw new UnauthorizedException('User tidak ditemukan atau tidak aktif');
        }

        // Revoke old refresh token (rotation)
        await this.prisma.refreshToken.update({
            where: { id: storedToken.id },
            data: { revoked_at: new Date() },
        });

        const tokens = await this.generateTokens({
            sub: user.id,
            email: user.email,
            global_role: user.global_role,
        });

        await this.storeRefreshToken(
            user.id,
            tokens.refresh_token,
            storedToken.user_agent ?? undefined,
            storedToken.ip_address ?? undefined,
        );

        return tokens;
    }

    // ─────────────────────────────────────────
    // Logout — revoke refresh token
    // ─────────────────────────────────────────
    async logout(userId: string, refreshToken: string) {
        const tokenHash = this.hashToken(refreshToken);

        await this.prisma.refreshToken.updateMany({
            where: {
                user_id: userId,
                token_hash: tokenHash,
                revoked_at: null,
            },
            data: { revoked_at: new Date() },
        });

        return { message: 'Logout berhasil' };
    }

    // ─────────────────────────────────────────
    // Forgot Password — generate reset token
    // ─────────────────────────────────────────
    async forgotPassword(dto: ForgotPasswordDto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });

        // Selalu return success message — jangan reveal apakah email exist (security)
        const genericResponse = {
            message: 'Jika email terdaftar, link reset password akan dikirim',
        };

        if (!user) {
            return genericResponse;
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = this.hashToken(resetToken);

        await this.prisma.passwordResetToken.create({
            data: {
                user_id: user.id,
                token_hash: tokenHash,
                expires_at: new Date(Date.now() + 1000 * 60 * 60), // 1 jam
            },
        });

        // TODO: Kirim email via EmailService (nodemailer)
        // Untuk dev, link reset di-log ke console
        const frontendUrl = this.configService.get<string>('FRONTEND_URL');
        console.log(`🔗 Reset password link: ${frontendUrl}/reset-password?token=${resetToken}`);

        return genericResponse;
    }

    // ─────────────────────────────────────────
    // Reset Password — validate token & update password
    // ─────────────────────────────────────────
    async resetPassword(dto: ResetPasswordDto) {
        const tokenHash = this.hashToken(dto.token);

        const resetToken = await this.prisma.passwordResetToken.findUnique({
            where: { token_hash: tokenHash },
        });

        if (!resetToken) {
            throw new BadRequestException('Token reset password tidak valid');
        }

        if (resetToken.used_at) {
            throw new BadRequestException('Token reset password sudah digunakan');
        }

        if (resetToken.expires_at < new Date()) {
            throw new BadRequestException('Token reset password sudah expired');
        }

        const password_hash = await bcrypt.hash(dto.new_password, 10);

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: resetToken.user_id },
                data: { password_hash },
            }),
            this.prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { used_at: new Date() },
            }),
            // Revoke semua refresh token user — force re-login di semua device
            this.prisma.refreshToken.updateMany({
                where: { user_id: resetToken.user_id, revoked_at: null },
                data: { revoked_at: new Date() },
            }),
        ]);

        return { message: 'Password berhasil diubah, silakan login kembali' };
    }

    // ─────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────
    private async generateTokens(payload: TokenPayload): Promise<AuthTokens> {
        const [access_token, refresh_token] = await Promise.all([
            this.jwtService.signAsync(payload, {
                secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
                expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY'),
            }),
            this.jwtService.signAsync(payload, {
                secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
                expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRY'),
            }),
        ]);

        return { access_token, refresh_token };
    }

    private async storeRefreshToken(
        userId: string,
        refreshToken: string,
        userAgent?: string,
        ipAddress?: string,
    ) {
        const tokenHash = this.hashToken(refreshToken);
        const expiryDays = this.parseExpiryToDays(
            this.configService.get<string>('JWT_REFRESH_EXPIRY') ?? '7d',
        );

        await this.prisma.refreshToken.create({
            data: {
                user_id: userId,
                token_hash: tokenHash,
                expires_at: new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000),
                user_agent: userAgent,
                ip_address: ipAddress,
            },
        });
    }

    private hashToken(token: string): string {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    private parseExpiryToDays(expiry: string): number {
        const match = expiry.match(/^(\d+)([dhm])$/);
        if (!match) return 7;

        const value = parseInt(match[1], 10);
        const unit = match[2];

        if (unit === 'd') return value;
        if (unit === 'h') return value / 24;
        if (unit === 'm') return value / (24 * 60);
        return 7;
    }

    private sanitizeUser(user: { password_hash?: string;[key: string]: unknown }) {
        const { password_hash, ...rest } = user;
        return rest;
    }
}