import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenerationsService } from './generations.service';
import { GenerationsController } from './generations.controller';
import { Generation } from './entities/generation.entity';
import { Template } from '../templates/entities/template.entity';
import { User } from '../users/entities/user.entity';
import { GeminiService } from '../common/services/gemini.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Generation, Template, User]),
  ],
  controllers: [GenerationsController],
  providers: [GenerationsService, GeminiService],
  exports: [GenerationsService],
})
export class GenerationsModule {}

