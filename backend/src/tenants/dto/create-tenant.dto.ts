import { IsString, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';

export class CreateTenantDto {
    @IsString()
    @MinLength(2, { message: 'Nama tenant minimal 2 karakter' })
    @MaxLength(100)
    name: string;

    @IsString()
    @MinLength(2)
    @MaxLength(50)
    @Matches(/^[a-z0-9-]+$/, {
        message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)',
    })
    slug: string;

    @IsOptional()
    @IsString()
    logo_url?: string;
}