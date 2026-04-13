import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { NextStepService } from '../next-step/next-step.service';
import { CheckEmailDto } from './dto/check-email.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly nextStepService: NextStepService,
  ) {}

  private normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  private validateInstitutionalEmail(email: string) {
    const domain = process.env.INSTITUTIONAL_EMAIL_DOMAIN;

    if (!domain || !email.endsWith(`@${domain}`)) {
      throw new ForbiddenException('Debes usar un correo institucional válido');
    }
  }

  async checkEmail(checkEmailDto: CheckEmailDto) {
    const email = this.normalizeEmail(checkEmailDto.email);

    this.validateInstitutionalEmail(email);

    const user = await this.usersService.findByEmail(email);

    return {
      exists: !!user,
      email,
    };
  }

  async register(registerDto: RegisterDto) {
    const email = this.normalizeEmail(registerDto.email);

    this.validateInstitutionalEmail(email);

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new BadRequestException('El usuario ya está registrado');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);

    const user = await this.usersService.createUser({
      email,
      fullName: registerDto.fullName.trim(),
      passwordHash,
      role: UserRole.USER,
    });

    await this.usersService.updateLastLogin(user.id);

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const nextStep = await this.nextStepService.resolve(user.id);

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      ...nextStep,
    };
  }

  async login(loginDto: LoginDto) {
    const email = this.normalizeEmail(loginDto.email);

    this.validateInstitutionalEmail(email);

    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Usuario inactivo');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.usersService.updateLastLogin(user.id);

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const nextStep = await this.nextStepService.resolve(user.id);

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      ...nextStep,
    };
  }

  async validateUser(userId: string) {
    return this.usersService.findById(userId);
  }

  async getMe(userId: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException();
    }

    const nextStep = await this.nextStepService.resolve(user.id);

    return {
      user,
      ...nextStep,
    };
  }
}