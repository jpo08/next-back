import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { CreateReportDto } from './dto/create-report.dto';
import { FilterReportsDto } from './dto/filter-reports.dto';
import { Report } from './entities/report.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
  ) {}

  findAll(filters?: FilterReportsDto): Promise<Report[]> {
    const where: any = {};
    if (filters?.type) where.reportableType = filters.type;
    if (filters?.reportableId) where.reportableId = filters.reportableId;

    if (filters?.from || filters?.to) {
      const from = filters.from ? new Date(filters.from) : new Date('1970-01-01');
      const to = filters.to ? new Date(filters.to) : new Date();
      where.createdAt = Between(from, to);
    }

    return this.reportRepository.find({
      where,
      order: { createdAt: 'DESC' },
    }).then((items) => {
      if (filters?.search) {
        const search = filters.search.toLowerCase();
        return items.filter((r) => r.reason.toLowerCase().includes(search));
      }
      return items;
    });
  }

  create(dto: CreateReportDto, userId: string): Promise<Report> {
    const report = this.reportRepository.create({
      userReporter: userId,
      reason: dto.reason,
      reportableId: dto.reportableId,
      reportableType: dto.reportableType,
    });
    return this.reportRepository.save(report);
  }

  findByUser(userId: string): Promise<Report[]> {
    return this.reportRepository.find({
      where: { userReporter: userId },
      order: { createdAt: 'DESC' },
    });
  }

  async remove(id: string): Promise<void> {
    const exists = await this.reportRepository.findOne({ where: { id } });
    if (!exists) throw new NotFoundException('Reporte no encontrado');
    await this.reportRepository.remove(exists);
  }
}

