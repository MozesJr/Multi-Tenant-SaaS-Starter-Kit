import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { TenantRole } from '@prisma/client';

export class InviteMemberDto {
    @IsEmail({}, { message: 'Email tidak valid' })
    email: string;

    @IsEnum(TenantRole, { message: 'Role harus ADMIN atau MEMBER' })
    role: TenantRole;

    @IsOptional()
    @IsString()
    custom_role_id?: string;
}