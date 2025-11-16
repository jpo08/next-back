import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PostStatus } from '../../posts/entities/post.entity';

export class GenerationToPostDto {
  @ApiProperty({
    description: 'Título del post',
    example: '5 Beneficios de la IA en Educación',
    minLength: 3,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty({ message: 'El título es obligatorio' })
  @MinLength(3, { message: 'El título debe tener al menos 3 caracteres' })
  @MaxLength(200, { message: 'El título no puede exceder 200 caracteres' })
  title: string;

  @ApiProperty({
    description: 'Plataformas donde se publicará',
    example: ['Twitter', 'LinkedIn'],
    type: [String],
  })
  @IsArray({ message: 'Las plataformas deben ser un array' })
  @IsNotEmpty({ message: 'Debes seleccionar al menos una plataforma' })
  @IsString({ each: true })
  platforms: string[];

  @ApiPropertyOptional({
    description: 'Estado inicial del post',
    example: 'draft',
    enum: PostStatus,
  })
  @IsEnum(PostStatus, { message: 'Estado inválido' })
  @IsOptional()
  status?: PostStatus;

  @ApiPropertyOptional({
    description: 'ID de categoría',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  categoryId?: string;
}