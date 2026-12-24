import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('rejects an unknown phone number without issuing a token', async () => {
    const prisma = createPrismaMock();
    const jwt = new JwtService();
    const sign = jest.spyOn(jwt, 'signAsync').mockResolvedValue('unused');
    const service = new AuthService(asPrismaService(prisma), jwt);
    prisma.user.findUnique.mockResolvedValue(null);

    const login = { phone: '+85512345000', password: 'test-password' };
    await expect(service.login(login)).rejects.toThrow(UnauthorizedException);
    expect(sign).not.toHaveBeenCalled();
  });
});
