import { IsString, IsUUID, IsArray, IsOptional, IsEnum, MinLength, MaxLength, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus } from '../entities/post.entity';

export class CreatePostDto {
  @ApiProperty({ 
    example: 'Los 5 beneficios de la IA en educación',
    minLength: 3,
    maxLength: 200
  })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ 
    example: 'La inteligencia artificial está revolucionando...',
    minLength: 10
  })
  @IsString()
  @MinLength(10)
  content: string;

  @ApiPropertyOptional({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({ 
    type: [String],
    example: ['Twitter', 'LinkedIn']
  })
  @IsArray()
  @IsString({ each: true })
  platforms: string[];

  @ApiPropertyOptional({ enum: PostStatus, default: PostStatus.Draft })
  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @ApiPropertyOptional({ example: '2024-12-31T10:00:00Z' })
  @IsDateString()
  @IsOptional()
  scheduledFor?: string;
}
