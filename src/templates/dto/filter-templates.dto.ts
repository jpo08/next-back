import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class FilterTemplatesDto {
  @ApiPropertyOptional({
    description: 'Filtrar por categoría',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar solo plantillas activas',
    example: true,
    type: Boolean,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Buscar en nombre y prompt',
    example: 'marketing',
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Ordenar por',
    example: 'popular',
    enum: ['recent', 'popular', 'name'],
  })
  @IsString()
  @IsOptional()
  sortBy?: 'recent' | 'popular' | 'name';
}