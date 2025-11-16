import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateGenerationDto {
  @ApiProperty({
    description: 'Prompt para generar contenido con IA',
    example: 'Escribe un post sobre los beneficios de la inteligencia artificial en la educación',
    minLength: 10,
    maxLength: 2000,
  })
  @IsString({ message: 'El prompt debe ser un texto' })
  @IsNotEmpty({ message: 'El prompt es obligatorio' })
  @MinLength(10, { message: 'El prompt debe tener al menos 10 caracteres' })
  @MaxLength(2000, { message: 'El prompt no puede exceder 2000 caracteres' })
  prompt: string;

  @ApiPropertyOptional({
    description: 'Plataforma objetivo para optimizar el contenido',
    example: 'Twitter',
    enum: ['Twitter', 'LinkedIn', 'Instagram', 'Facebook', 'TikTok'],
  })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiPropertyOptional({
    description: 'ID de plantilla a usar como base',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4', { message: 'El templateId debe ser un UUID válido' })
  @IsOptional()
  templateId?: string;
}