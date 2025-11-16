import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ enum: ['USER', 'POST'] })
  @IsString()
  @IsIn(['USER', 'POST'])
  reportableType: 'USER' | 'POST';

  @ApiProperty()
  @IsUUID()
  reportableId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason: string;
}

