import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Template } from './entities/template.entity';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { FilterTemplatesDto } from './dto/filter-templates.dto';
import { Category } from '../categories/entities/category.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class TemplatesService {
  constructor(
    @InjectRepository(Template)
    private readonly templateRepository: Repository<Template>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createDto: CreateTemplateDto, userId: string): Promise<Template> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('Usuario no encontrado');
    }

    let category: Category | null = null;
    if (createDto.categoryId) {
      category = await this.categoryRepository.findOne({
        where: { id: createDto.categoryId },
      });
      
      if (!category) {
        throw new BadRequestException('Categoría no encontrada');
      }
    }

    const template = this.templateRepository.create({
      ...createDto,
      user,
      category,
      isActive: createDto.isActive ?? true,
      usageCount: 0,
    });

    return this.templateRepository.save(template);
  }

  async findAll(filters: FilterTemplatesDto): Promise<Template[]> {
    const query = this.templateRepository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.category', 'category')
      .leftJoinAndSelect('template.user', 'user');

    // Solo plantillas activas para usuarios normales
    if (filters.isActive !== false) {
      query.andWhere('template.isActive = :isActive', { isActive: true });
    }

    if (filters.categoryId) {
      query.andWhere('template.category.id = :categoryId', { categoryId: filters.categoryId });
    }

    if (filters.search) {
      query.andWhere(
        '(template.name ILIKE :search OR template.prompt ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Ordenamiento
    switch (filters.sortBy) {
      case 'popular':
        query.orderBy('template.usageCount', 'DESC');
        break;
      case 'name':
        query.orderBy('template.name', 'ASC');
        break;
      case 'recent':
      default:
        query.orderBy('template.createdAt', 'DESC');
    }

    return query.getMany();
  }

  async findOne(id: string): Promise<Template> {
    const template = await this.templateRepository.findOne({
      where: { id },
      relations: ['category', 'user'],
    });

    if (!template) {
      throw new NotFoundException('Plantilla no encontrada');
    }

    return template;
  }

  async findMyTemplates(userId: string): Promise<Template[]> {
    return this.templateRepository.find({
      where: { user: { id: userId } },
      relations: ['category', 'user'], // ✅ CAMBIO 3: Agregar relación 'user'
      order: { createdAt: 'DESC' },
    });
  }

  async update(id: string, updateDto: UpdateTemplateDto, userId: string): Promise<Template> {
    const template = await this.findOne(id);

    if (template.user.id !== userId) {
      throw new ForbiddenException('No tienes permisos para editar esta plantilla');
    }

    if (updateDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateDto.categoryId },
      });
      if (!category) {
      
        throw new BadRequestException('Categoría no encontrada');
      }
      template.category = category;
    }

    Object.assign(template, updateDto);
    return this.templateRepository.save(template);
  }

  async remove(id: string, userId: string): Promise<void> {
    const template = await this.findOne(id);

    if (template.user.id !== userId) {
      throw new ForbiddenException('No tienes permisos para eliminar esta plantilla');
    }

    await this.templateRepository.remove(template);
  }

  async incrementUsage(id: string): Promise<void> {
    await this.templateRepository.increment({ id }, 'usageCount', 1);
  }

  // Estadísticas
  async getPopularTemplates(limit: number = 10): Promise<Template[]> {
    return this.templateRepository.find({
      where: { isActive: true },
      relations: ['category', 'user'],
      order: { usageCount: 'DESC' },
      take: limit,
    });
  }
}

