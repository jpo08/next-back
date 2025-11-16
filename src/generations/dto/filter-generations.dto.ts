import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class FilterGenerationsDto {
  @ApiPropertyOptional({
    description: 'Filtrar por plataforma',
    example: 'Twitter',
  })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por modelo de IA usado',
    example: 'gemini-1.5-flash',
  })
  @IsString()
  @IsOptional()
  model?: string;

  @ApiPropertyOptional({
    description: 'Buscar en prompt y resultado',
    example: 'inteligencia artificial',
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filtrar generaciones vinculadas a un post',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  postId?: string;
}