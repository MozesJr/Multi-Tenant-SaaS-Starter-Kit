import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    UseGuards,
    Req,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser, AuthenticatedUser } from '@common/decorators/current-user.decorator';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/register
    // ─────────────────────────────────────────
    @Public()
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/login
    // ─────────────────────────────────────────
    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() dto: LoginDto, @Req() req: Request) {
        const userAgent = req.headers['user-agent'];
        const ipAddress = req.ip;
        return this.authService.login(dto, userAgent, ipAddress);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/refresh
    // ─────────────────────────────────────────
    @Public()
    @UseGuards(JwtRefreshGuard)
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    async refresh(@CurrentUser() user: AuthenticatedUser & { refresh_token: string }) {
        return this.authService.refreshTokens(user.sub, user.refresh_token);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/logout
    // ─────────────────────────────────────────
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout(@CurrentUser() user: AuthenticatedUser, @Body() dto: RefreshTokenDto) {
        return this.authService.logout(user.sub, dto.refresh_token);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/forgot-password
    // ─────────────────────────────────────────
    @Public()
    @Post('forgot-password')
    @HttpCode(HttpStatus.OK)
    async forgotPassword(@Body() dto: ForgotPasswordDto) {
        return this.authService.forgotPassword(dto);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/auth/reset-password
    // ─────────────────────────────────────────
    @Public()
    @Post('reset-password')
    @HttpCode(HttpStatus.OK)
    async resetPassword(@Body() dto: ResetPasswordDto) {
        return this.authService.resetPassword(dto);
    }
}