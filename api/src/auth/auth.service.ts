import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import * as bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async signup(dto: SignupDto) {
    const passwordHash = await argon2.hash(dto.password);
    try {
      const user = await this.prisma.user.create({ data: {
        name: dto.name,
        phone: dto.phone,
        passwordHash,
        role: dto.role ?? UserRole.BUYER,
      } });
      return this.issueToken(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Phone number is already registered');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    const validPassword = user?.passwordHash
      ? user.passwordHash.startsWith('$argon2')
        ? await argon2.verify(user.passwordHash, dto.password)
        : await bcrypt.compare(dto.password, user.passwordHash)
      : false;
    if (!user || !validPassword) {
      throw new UnauthorizedException('Invalid phone number or password');
    }
    if (!user.passwordHash!.startsWith('$argon2')) {
      await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: await argon2.hash(dto.password) } });
    }
    return this.issueToken(user);
  }

  private async issueToken(user: { id: string; name: string; phone: string; role: UserRole }) {
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return {
      accessToken,
      tokenType: 'Bearer',
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
    };
  }
}
