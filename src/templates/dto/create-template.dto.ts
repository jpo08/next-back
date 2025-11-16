import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateTemplateDto {
  @ApiProperty({
    description: 'Nombre descriptivo de la plantilla',
    example: 'Post educativo sobre tecnología',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede exceder 100 caracteres' })
  name: string;

  @ApiProperty({
    description: 'Prompt base de la plantilla',
    example: 'Escribe un post educativo sobre [TEMA] explicando sus beneficios y aplicaciones prácticas',
    minLength: 20,
    maxLength: 2000,
  })
  @IsString()
  @IsNotEmpty({ message: 'El prompt es obligatorio' })
  @MinLength(20, { message: 'El prompt debe tener al menos 20 caracteres' })
  @MaxLength(2000, { message: 'El prompt no puede exceder 2000 caracteres' })
  prompt: string;

  @ApiPropertyOptional({
    description: 'ID de categoría',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID('all', { message: 'El categoryId debe ser un UUID válido' }) 
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Si la plantilla está activa y visible públicamente',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'isActive debe ser true o false' })
  isActive?: boolean;
}