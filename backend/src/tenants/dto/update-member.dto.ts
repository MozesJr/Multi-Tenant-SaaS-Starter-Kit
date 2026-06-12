import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TenantRole } from '@prisma/client';

export class UpdateMemberDto {
    @IsOptional()
    @IsEnum(TenantRole, { message: 'Role harus ADMIN atau MEMBER' })
    role?: TenantRole;

    @IsOptional()
    @IsString()
    custom_role_id?: string | null;
}