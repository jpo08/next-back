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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { FilterPostsDto } from './dto/filter-posts.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseUUIDPipe } from '../common/pipes/parse-uuid.pipe';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@ApiTags('posts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Crear un nuevo post' })
  @ApiResponse({ status: 201, description: 'Post creado exitosamente' })
  create(@Body() createPostDto: CreatePostDto) {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.create(mockUserId, createPostDto);
  }

  @Get()
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Listar todos los posts con filtros' })
  findAll(@Query() filters: FilterPostsDto) {
    return this.postsService.findAll(filters);
  }

  @Get('favorites')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener posts favoritos' })
  getFavorites() {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.getUserFavorites(mockUserId);
  }

  @Get(':id')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Obtener un post por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findOne(id);
  }

  @Patch(':id')
  @Roles('user', 'admin')
  @ApiOperation({ summary: 'Actualizar un post' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePostDto: UpdatePostDto
  ) {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.update(id, mockUserId, updatePostDto);
  }

  @Delete(':id')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un post' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.remove(id, mockUserId);
  }

  @Post(':id/favorite')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Agregar a favoritos' })
  addFavorite(@Param('id', ParseUUIDPipe) id: string) {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.addFavorite(mockUserId, id);
  }

  @Delete(':id/favorite')
  @Roles('user', 'admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar de favoritos' })
  removeFavorite(@Param('id', ParseUUIDPipe) id: string) {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    return this.postsService.removeFavorite(mockUserId, id);
  }
}

