import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly config: ConfigService, private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'changeme',
    });
  }

  async validate(payload: any) {
    const user = await this.usersService.findOneById ? await this.usersService.findOneById(payload.sub) : await this.usersService.findOneById(payload.sub);
    if (user && (user as any).password) delete (user as any).password;
    return user;
  }
}
