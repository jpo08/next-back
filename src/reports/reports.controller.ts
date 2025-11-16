import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseUUIDPipe } from '../common/pipes/parse-uuid.pipe';
import { CreateReportDto } from './dto/create-report.dto';
import { FilterReportsDto } from './dto/filter-reports.dto';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear reporte (USER|POST)' })
  @ApiResponse({ status: 201, description: 'Reporte creado' })
  create(@Body() dto: CreateReportDto, @GetUser('id') userId: string) {
    return this.reportsService.create(dto, userId);
  }

  @Get('me')
  @ApiOperation({ summary: 'Listar mis reportes' })
  findMine(@GetUser('id') userId: string) {
    return this.reportsService.findByUser(userId);
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: '[ADMIN] Listar todos los reportes' })
  findAll(@Query() filters: FilterReportsDto) {
    return this.reportsService.findAll(filters);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: '[ADMIN] Eliminar reporte' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.reportsService.remove(id);
  }
}

