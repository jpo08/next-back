import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GenerationsService } from './generations.service';
import { CreateGenerationDto } from './dto/create-generation.dto';
import { FilterGenerationsDto } from './dto/filter-generations.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@ApiTags('generations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('generations')
export class GenerationsController {
  constructor(private readonly generationsService: GenerationsService) {}

  @Post()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Crear nueva generación con IA' })
  @ApiResponse({ status: 201, description: 'Generación creada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  create(
    @Body() createDto: CreateGenerationDto,
    @GetUser('id') userId: string,
  ) {
    return this.generationsService.create(createDto, userId);
  }

  @Get()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Listar generaciones del usuario actual' })
  @ApiResponse({ status: 200, description: 'Lista de generaciones' })
  findAll(
    @Query() filters: FilterGenerationsDto,
    @GetUser('id') userId: string,
  ) {
    return this.generationsService.findAll(filters, userId);
  }

  @Get('stats')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener estadísticas de generaciones' })
  @ApiResponse({ status: 200, description: 'Estadísticas del usuario' })
  getStats(@GetUser('id') userId: string) {
    return this.generationsService.getStats(userId);
  }

  @Get('all')
  @Roles('admin')
  @ApiOperation({ summary: '[ADMIN] Listar todas las generaciones' })
  @ApiResponse({ status: 200, description: 'Lista completa de generaciones' })
  findAllAdmin() {
    return this.generationsService.findAllAdmin();
  }

  @Get(':id')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener generación por ID' })
  @ApiResponse({ status: 200, description: 'Generación encontrada' })
  @ApiResponse({ status: 404, description: 'Generación no encontrada' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser('id') userId: string,
  ) {
    return this.generationsService.findOne(id, userId);
  }

  @Post(':id/link-post/:postId')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Vincular generación a un post' })
  @ApiResponse({ status: 200, description: 'Generación vinculada' })
  @ApiResponse({ status: 400, description: 'Ya está vinculada' })
  linkToPost(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('postId', ParseUUIDPipe) postId: string,
    @GetUser('id') userId: string,
  ) {
    return this.generationsService.linkToPost(id, postId, userId);
  }

  @Delete(':id')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar generación' })
  @ApiResponse({ status: 204, description: 'Generación eliminada' })
  @ApiResponse({ status: 404, description: 'Generación no encontrada' })
  remove(@Param('id', ParseUUIDPipe) id: string, @GetUser('id') userId: string) {
    return this.generationsService.remove(id, userId);
  }
}

