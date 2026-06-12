import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class RegisterDto {
    @IsEmail({}, { message: 'Email tidak valid' })
    email: string;

    @IsString()
    @MinLength(8, { message: 'Password minimal 8 karakter' })
    @MaxLength(72, { message: 'Password maksimal 72 karakter' })
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password harus mengandung huruf besar, huruf kecil, dan angka',
    })
    password: string;

    @IsString()
    @MinLength(2, { message: 'Nama minimal 2 karakter' })
    @MaxLength(100)
    full_name: string;
}