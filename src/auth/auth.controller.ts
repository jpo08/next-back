import { Controller, Post, Body, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ApiTags } from '@nestjs/swagger';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService,  private readonly usersService: UsersService) {}

  @Post('login')
  async login(@Body() dto: LoginDto) {
    const user = await this.authService.validateUserByEmail(dto.email, dto.password);
    return this.authService.login(user);
  }

    @Post('register')
    async register(@Body() dto: RegisterDto) {
        // check duplicate
        const existing = await this.usersService.findByEmail(dto.email);
        if (existing) {
            throw new BadRequestException('Email already registered');
        }
        const userToCreate: any = {
            email: dto.email,
            name: dto.name,
            username: dto.username || dto.email.split('@')[0],
            password: dto.password,
        };
        if (dto.roleId) userToCreate.role = { id: dto.roleId };
        const user = await this.usersService.create(userToCreate);
        const { passwordHash, ...userWithoutPassword } = user;  
        return { ok: true, user: userWithoutPassword };
    }

 
  @Post('logout')
  async logout(@Req() req: any) {
    
    return { ok: true };
  }
}
