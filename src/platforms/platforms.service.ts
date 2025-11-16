import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Platform } from './entities/platform.entity';
import { CreatePlatformDto } from './dto/create-platform.dto';
import { UpdatePlatformDto } from './dto/update-platform.dto';

@Injectable()
export class PlatformsService {
  constructor(
    @InjectRepository(Platform)
    private readonly platformRepository: Repository<Platform>,
  ) {}

  async create(createPlatformDto: CreatePlatformDto): Promise<Platform> {
    // Validar que no exista plataforma con el mismo nombre
    const existing = await this.platformRepository.findOne({
      where: { name: createPlatformDto.name },
    });

    if (existing) {
      throw new BadRequestException('Ya existe una plataforma con ese nombre');
    }

    const platform = this.platformRepository.create(createPlatformDto);
    return this.platformRepository.save(platform);
  }

  async findAll(): Promise<Platform[]> {
    return this.platformRepository.find({
      order: { name: 'ASC' },
    });
  }

  async findOne(name: string): Promise<Platform> {
    const platform = await this.platformRepository.findOne({ 
      where: { name },
    });

    if (!platform) {
      throw new NotFoundException('Plataforma no encontrada');
    }

    return platform;
  }

  async update(name: string, updatePlatformDto: UpdatePlatformDto): Promise<Platform> {
    const platform = await this.findOne(name);

    // Si se actualiza el nombre, validar que no exista
    if (updatePlatformDto.name && updatePlatformDto.name !== name) {
      const existing = await this.platformRepository.findOne({
        where: { name: updatePlatformDto.name },
      });

      if (existing) {
        throw new BadRequestException('Ya existe una plataforma con ese nombre');
      }
    }

    Object.assign(platform, updatePlatformDto);
    return this.platformRepository.save(platform);
  }

  async remove(name: string): Promise<void> {
    const platform = await this.findOne(name);
    await this.platformRepository.remove(platform);
  }

  async count(): Promise<number> {
    return this.platformRepository.count();
  }
}

