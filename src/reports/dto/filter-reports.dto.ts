import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export class FilterReportsDto {
  @ApiProperty({ required: false, enum: ['USER', 'POST'] })
  @IsOptional()
  @IsString()
  @IsIn(['USER', 'POST'])
  type?: 'USER' | 'POST';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  reportableId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  from?: string; // ISO date

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  to?: string; // ISO date

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string; // in reason
}

