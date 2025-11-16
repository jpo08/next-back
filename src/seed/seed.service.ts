import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../roles/entities/role.entity';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async runSeed() {
    console.log(' Ejecutando seed vía endpoint...');

    // --- Roles base ---
    const baseRoles = [
      { name: 'admin', description: 'Administrador del sistema' },
      { name: 'Creator', description: 'Creador de contenido' },
      { name: 'user', description: 'Usuario regular' },
    ];

    for (const roleData of baseRoles) {
      const exists = await this.roleRepo.findOne({ where: { name: roleData.name } });
      if (!exists) {
        const newRole = this.roleRepo.create(roleData);
        await this.roleRepo.save(newRole);
        console.log(` Rol creado: ${newRole.name}`);
      }
    }

    // --- Usuarios base ---
    const roles = await this.roleRepo.find();
    const adminRole = roles.find((r) => r.name === 'admin');
    const creatorRole = roles.find((r) => r.name === 'Creator');
    const userRole = roles.find((r) => r.name === 'user');

    const usersSeed = [
      { email: 'admin@example.com', name: 'Admin User', password: 'Admin123', role: adminRole },
      { email: 'creator@example.com', name: 'Creator User', password: 'Creator123', role: creatorRole },
      { email: 'user@example.com', name: 'Regular User', password: 'User123', role: userRole },
    ];

    for (const u of usersSeed) {
      const exists = await this.userRepo.findOne({ where: { email: u.email } });
      if (!exists) {
        const passwordHash = await bcrypt.hash(u.password, 10);
        const user = this.userRepo.create({
          email: u.email,
          name: u.name,
          passwordHash,
          role: u.role,
        });
        await this.userRepo.save(user);
        console.log(` Usuario creado: ${u.email}`);
      }
    }

    return { message: 'Seed ejecutado correctamente' };
  }
}

