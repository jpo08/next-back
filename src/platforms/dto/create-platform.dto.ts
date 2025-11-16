import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreatePlatformDto {
  @ApiProperty({
    description: 'Nombre de la plataforma (será la clave primaria)',
    example: 'Instagram',
    minLength: 2,
    maxLength: 100,
  })
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede exceder 100 caracteres' })
  @Matches(/^[a-zA-Z0-9\s]+$/, { 
    message: 'El nombre solo puede contener letras, números y espacios' 
  })
  name: string;
}