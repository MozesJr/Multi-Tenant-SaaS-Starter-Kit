import { IsString, IsNotEmpty, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';

export class AcceptInviteDto {
    @IsString()
    @IsNotEmpty({ message: 'Token invite wajib diisi' })
    token: string;

    // Wajib diisi jika user belum punya akun
    @IsOptional()
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password harus mengandung huruf besar, huruf kecil, dan angka',
    })
    password?: string;

    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    full_name?: string;
}