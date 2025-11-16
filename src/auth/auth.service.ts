import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUserByEmail(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');

    const pwMatches = await bcrypt.compare(password, user.passwordHash);
    if (!pwMatches) throw new UnauthorizedException('Credenciales inválidas');

    const safeUser = { ...user };
    if ('password' in safeUser) delete (safeUser as any).password;
    return safeUser;
  }

  async login(user: any) {
    const payload = { sub: user.id, email: user.email, role: user.role?.name };
    return {
      access_token: this.jwtService.sign(payload),
      user,
    };
  }
}