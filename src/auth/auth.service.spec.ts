import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

type PrismaMock = {
  user: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
};

type JwtMock = {
  signAsync: jest.Mock;
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  let jwtService: JwtMock;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    jwtService = {
      signAsync: jest.fn(),
    };

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as unknown as JwtService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('registers a new user and returns access token', async () => {
    const dto: RegisterDto = {
      email: '  USER@EXAMPLE.COM ',
      password: 'secret123',
      name: '  John Doe  ',
    };
    const createdAt = new Date('2026-02-17T00:00:00.000Z');
    const createdUser = {
      id: 1,
      email: 'user@example.com',
      name: 'John Doe',
      role: UserRole.CUSTOMER,
      createdAt,
    };

    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(createdUser);
    jwtService.signAsync.mockResolvedValue('token-123');
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');

    const result = await service.register(dto);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'user@example.com' },
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        name: 'John Doe',
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: 'user@example.com',
      role: UserRole.CUSTOMER,
    });
    expect(result).toEqual({
      accessToken: 'token-123',
      user: createdUser,
    });
  });

  it('throws conflict exception when email already exists on register', async () => {
    const dto: RegisterDto = {
      email: 'user@example.com',
      password: 'secret123',
      name: 'John',
    };

    prisma.user.findUnique.mockResolvedValue({ id: 1 });

    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws unauthorized exception when user is not found on login', async () => {
    const dto: LoginDto = {
      email: 'missing@example.com',
      password: 'secret123',
    };

    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.login(dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('throws unauthorized exception when password does not match on login', async () => {
    const dto: LoginDto = {
      email: 'user@example.com',
      password: 'wrong-password',
    };

    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'user@example.com',
      name: 'John',
      role: UserRole.CUSTOMER,
      createdAt: new Date('2026-02-17T00:00:00.000Z'),
      passwordHash: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(service.login(dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('logs in and returns token with user payload without password hash', async () => {
    const dto: LoginDto = {
      email: ' USER@EXAMPLE.COM ',
      password: 'secret123',
    };
    const createdAt = new Date('2026-02-17T00:00:00.000Z');

    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      email: 'user@example.com',
      name: 'John',
      role: UserRole.ADMIN,
      createdAt,
      passwordHash: 'stored-hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jwtService.signAsync.mockResolvedValue('token-admin');

    const result = await service.login(dto);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'user@example.com' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        passwordHash: true,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 5,
      email: 'user@example.com',
      role: UserRole.ADMIN,
    });
    expect(result).toEqual({
      accessToken: 'token-admin',
      user: {
        id: 5,
        email: 'user@example.com',
        name: 'John',
        role: UserRole.ADMIN,
        createdAt,
      },
    });
  });

  it('returns current user profile by id', async () => {
    const createdAt = new Date('2026-02-17T00:00:00.000Z');
    const user = {
      id: 9,
      email: 'user@example.com',
      name: 'John',
      role: UserRole.CUSTOMER,
      createdAt,
    };

    prisma.user.findUnique.mockResolvedValue(user);

    const result = await service.me(9);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 9 },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });
    expect(result).toEqual(user);
  });

  it('throws unauthorized exception when current user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.me(999)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
