import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PlatformsService } from './platforms.service';
import { CreatePlatformDto } from './dto/create-platform.dto';
import { UpdatePlatformDto } from './dto/update-platform.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@ApiTags('Platforms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('platforms')
export class PlatformsController {
  constructor(private readonly platformsService: PlatformsService) {}

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Crear nueva plataforma (solo admin)' })
  @ApiResponse({ status: 201, description: 'Plataforma creada exitosamente' })
  @ApiResponse({ status: 400, description: 'Ya existe una plataforma con ese nombre' })
  @ApiResponse({ status: 403, description: 'Sin permisos de administrador' })
  create(@Body() createPlatformDto: CreatePlatformDto) {
    return this.platformsService.create(createPlatformDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas las plataformas' })
  @ApiResponse({ status: 200, description: 'Lista de plataformas' })
  findAll() {
    return this.platformsService.findAll();
  }

  @Get('count')
  @ApiOperation({ summary: 'Obtener total de plataformas' })
  @ApiResponse({ status: 200, description: 'Total de plataformas', type: Number })
  async count(@Res() res: Response) {
    const total = await this.platformsService.count();
    return res.status(200).send(String(total));
  }

  @Get(':name')
  @ApiOperation({ summary: 'Obtener plataforma por nombre' })
  @ApiResponse({ status: 200, description: 'Plataforma encontrada' })
  @ApiResponse({ status: 404, description: 'Plataforma no encontrada' })
  findOne(@Param('name') name: string) {
    return this.platformsService.findOne(name);
  }

  @Patch(':name')
  @Roles('admin')
  @ApiOperation({ summary: 'Actualizar plataforma (solo admin)' })
  @ApiResponse({ status: 200, description: 'Plataforma actualizada' })
  @ApiResponse({ status: 400, description: 'Nombre duplicado' })
  @ApiResponse({ status: 404, description: 'Plataforma no encontrada' })
  @ApiResponse({ status: 403, description: 'Sin permisos de administrador' })
  update(
    @Param('name') name: string,
    @Body() updatePlatformDto: UpdatePlatformDto,
  ) {
    return this.platformsService.update(name, updatePlatformDto);
  }

  @Delete(':name')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar plataforma (solo admin)' })
  @ApiResponse({ status: 204, description: 'Plataforma eliminada' })
  @ApiResponse({ status: 404, description: 'Plataforma no encontrada' })
  @ApiResponse({ status: 403, description: 'Sin permisos de administrador' })
  remove(@Param('name') name: string) {
    return this.platformsService.remove(name);
  }
}

