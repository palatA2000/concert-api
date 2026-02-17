import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

type AuthServiceMock = {
  register: jest.Mock;
  login: jest.Mock;
  me: jest.Mock;
};

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthServiceMock;

  beforeEach(() => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      me: jest.fn(),
    };

    controller = new AuthController(authService as unknown as AuthService);
  });

  it('delegates register to auth service', async () => {
    const dto: RegisterDto = {
      email: 'user@example.com',
      password: 'secret123',
      name: 'John',
    };
    authService.register.mockResolvedValue({ accessToken: 'token' });

    const result = await controller.register(dto);

    expect(authService.register).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ accessToken: 'token' });
  });

  it('delegates login to auth service', async () => {
    const dto: LoginDto = {
      email: 'user@example.com',
      password: 'secret123',
    };
    authService.login.mockResolvedValue({ accessToken: 'token' });

    const result = await controller.login(dto);

    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ accessToken: 'token' });
  });

  it('delegates me to auth service with user id from token payload', async () => {
    const request = {
      user: { sub: 42 },
    };
    const meResponse = {
      id: 42,
      email: 'user@example.com',
      name: 'John',
      role: 'CUSTOMER',
      createdAt: new Date('2026-02-17T00:00:00.000Z'),
    };
    authService.me.mockResolvedValue(meResponse);

    const result = await controller.me(request);

    expect(authService.me).toHaveBeenCalledWith(42);
    expect(result).toEqual(meResponse);
  });
});
