import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Generation } from './entities/generation.entity';
import { CreateGenerationDto } from './dto/create-generation.dto';
import { FilterGenerationsDto } from './dto/filter-generations.dto';
import { GeminiService } from '../common/services/gemini.service';
import { Template } from '../templates/entities/template.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class GenerationsService {
  constructor(
    @InjectRepository(Generation)
    private readonly generationRepository: Repository<Generation>,
    @InjectRepository(Template)
    private readonly templateRepository: Repository<Template>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly geminiService: GeminiService,
  ) {}

  async create(createDto: CreateGenerationDto, userId: string): Promise<Generation> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    let aiResult;
    let finalPrompt = createDto.prompt;

    // Si usa plantilla, combinar prompts
    if (createDto.templateId) {
      const template = await this.templateRepository.findOne({
        where: { id: createDto.templateId, isActive: true },
      });

      if (!template) {
        throw new NotFoundException('Plantilla no encontrada o inactiva');
      }

      // Incrementar contador de uso
      template.usageCount += 1;
      await this.templateRepository.save(template);

      // Generar con plantilla
      aiResult = await this.geminiService.generateFromTemplate(
        template.prompt,
        createDto.prompt,
        createDto.platform,
      );
    } else {
      // Generar sin plantilla
      aiResult = await this.geminiService.generateContent(createDto.prompt, createDto.platform);
    }

    const generation = this.generationRepository.create({
      user,
      prompt: finalPrompt,
      result: aiResult.content,
      model: aiResult.model,
      platform: createDto.platform || null,
      tokensUsed: aiResult.tokensUsed || null,
      responseTime: aiResult.responseTime,
    });

    return this.generationRepository.save(generation);
  }

  async findAll(filters: FilterGenerationsDto, userId: string): Promise<Generation[]> {
    const query = this.generationRepository
      .createQueryBuilder('generation')
      .leftJoinAndSelect('generation.user', 'user')
      .leftJoinAndSelect('generation.post', 'post')
      .where('generation.user.id = :userId', { userId });

    if (filters.platform) {
      query.andWhere('generation.platform = :platform', { platform: filters.platform });
    }

    if (filters.model) {
      query.andWhere('generation.model = :model', { model: filters.model });
    }

    if (filters.postId) {
      query.andWhere('generation.post.id = :postId', { postId: filters.postId });
    }

    if (filters.search) {
      query.andWhere(
        '(generation.prompt ILIKE :search OR generation.result ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    return query.orderBy('generation.createdAt', 'DESC').getMany();
  }

  async findOne(id: string, userId: string): Promise<Generation> {
    const generation = await this.generationRepository.findOne({
      where: { id, user: { id: userId } },
      relations: ['user', 'post'],
    });

    if (!generation) {
      throw new NotFoundException('Generación no encontrada');
    }

    return generation;
  }

  async linkToPost(generationId: string, postId: string, userId: string): Promise<Generation> {
    const generation = await this.findOne(generationId, userId);

    if (generation.post) {
      throw new BadRequestException('Esta generación ya está vinculada a un post');
    }

    generation.post = { id: postId } as any;
    return this.generationRepository.save(generation);
  }

  async remove(id: string, userId: string): Promise<void> {
    const generation = await this.findOne(id, userId);
    await this.generationRepository.remove(generation);
  }

  // Método admin para obtener todas las generaciones
  async findAllAdmin(): Promise<Generation[]> {
    return this.generationRepository.find({
      relations: ['user', 'post'],
      order: { createdAt: 'DESC' },
    });
  }

  // Estadísticas de uso
  async getStats(userId: string): Promise<any> {
    const generations = await this.generationRepository.find({
      where: { user: { id: userId } },
    });

    const totalGenerations = generations.length;
    const totalTokens = generations.reduce((sum, g) => sum + (g.tokensUsed || 0), 0);
    const avgResponseTime = generations.length > 0
      ? generations.reduce((sum, g) => sum + (g.responseTime || 0), 0) / generations.length
      : 0;

    const platformStats = generations.reduce((acc, g) => {
      if (g.platform) {
        acc[g.platform] = (acc[g.platform] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return {
      totalGenerations,
      totalTokens,
      avgResponseTime: Math.round(avgResponseTime),
      platformStats,
      generationsLinkedToPosts: generations.filter(g => g.post).length,
    };
  }
}

