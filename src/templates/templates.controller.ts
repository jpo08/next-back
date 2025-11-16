import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { FilterTemplatesDto } from './dto/filter-templates.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@ApiTags('templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Post()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Crear nueva plantilla' })
  @ApiResponse({ status: 201, description: 'Plantilla creada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  create(@Body() createDto: CreateTemplateDto, @GetUser('id') userId: string) {
    return this.templatesService.create(createDto, userId);
  }

  @Get()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Listar plantillas públicas' })
  @ApiResponse({ status: 200, description: 'Lista de plantillas activas' })
  findAll(@Query() filters: FilterTemplatesDto) {
    return this.templatesService.findAll(filters);
  }

  @Get('my-templates')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Listar mis plantillas creadas' })
  @ApiResponse({ status: 200, description: 'Lista de plantillas del usuario' })
  findMyTemplates(@GetUser('id') userId: string) {
    return this.templatesService.findMyTemplates(userId);
  }

  @Get('popular')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener plantillas más populares' })
  @ApiResponse({ status: 200, description: 'Top 10 plantillas más usadas' })
  getPopular() {
    return this.templatesService.getPopularTemplates(10);
  }

  @Get(':id')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener plantilla por ID' })
  @ApiResponse({ status: 200, description: 'Plantilla encontrada' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.templatesService.findOne(id);
  }

  @Patch(':id')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Actualizar plantilla' })
  @ApiResponse({ status: 200, description: 'Plantilla actualizada' })
  @ApiResponse({ status: 403, description: 'No tienes permisos' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateTemplateDto,
    @GetUser('id') userId: string,
  ) {
    return this.templatesService.update(id, updateDto, userId);
  }

  @Delete(':id')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar plantilla' })
  @ApiResponse({ status: 204, description: 'Plantilla eliminada' })
  @ApiResponse({ status: 403, description: 'No tienes permisos' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  remove(@Param('id', ParseUUIDPipe) id: string, @GetUser('id') userId: string) {
    return this.templatesService.remove(id, userId);
  }

  @Post(':id/use')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Incrementar contador de uso de plantilla' })
  @ApiResponse({ status: 200, description: 'Contador incrementado' })
  incrementUsage(@Param('id', ParseUUIDPipe) id: string) {
    return this.templatesService.incrementUsage(id);
  }
}

