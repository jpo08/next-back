import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Role } from '../roles/entities/role.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFollow } from './entities/user-follow.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserFollow)
    private readonly userFollowRepository: Repository<UserFollow>,
  ) {}

  findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOneById(id: string): Promise<User> {
    const found = await this.userRepository.findOne({ where: { id } });
    if (!found) throw new NotFoundException('User not found');
    return found;
  }

  async findByEmail(email: string) {
            return this.userRepository.findOne({ where: { email }, relations: ['role'] });
  }

          


  async create(dto: CreateUserDto): Promise<User> {
    const exists = await this.userRepository.findOne({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepository.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
    });

    if (dto.roleId) {
      user.role = { id: dto.roleId } as Role;
    }
    return this.userRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOneById(id);
    if (dto.email) user.email = dto.email;
    if (dto.name) user.name = dto.name;
    if (dto.password) user.passwordHash = await bcrypt.hash(dto.password, 10);
    if (dto.roleId) user.role = { id: dto.roleId } as Role;
    await this.userRepository.save(user);
    return this.findOneById(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOneById(id);
    await this.userRepository.softDelete(user.id);
  }

  async follow(userId: string, targetUserId: string): Promise<void> {
    if (userId === targetUserId) {
      throw new BadRequestException('No puedes seguirte a ti mismo');
    }
    const target = await this.findOneById(targetUserId);
    const existing = await this.userFollowRepository.findOne({ where: { followerId: userId, followingId: targetUserId } });
    if (existing) throw new BadRequestException('Ya sigues a este usuario');
    const follow = this.userFollowRepository.create({ followerId: userId, followingId: targetUserId, follower: { id: userId } as User, following: target });
    await this.userFollowRepository.save(follow);
  }

  async unfollow(userId: string, targetUserId: string): Promise<void> {
    const result = await this.userFollowRepository.delete({ followerId: userId, followingId: targetUserId });
    if (result.affected === 0) throw new NotFoundException('No estás siguiendo a este usuario');
  }

  async getFollowers(userId: string): Promise<User[]> {
    const follows = await this.userFollowRepository.find({ where: { followingId: userId }, relations: { follower: true } });
    return follows.map((f) => f.follower);
  }

  async getFollowing(userId: string): Promise<User[]> {
    const follows = await this.userFollowRepository.find({ where: { followerId: userId }, relations: { following: true } });
    return follows.map((f) => f.following);
  }
}

