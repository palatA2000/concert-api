import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

type AuthServiceMock = {
  register: jest.Mock;
  login: jest.Mock;
};

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthServiceMock;

  beforeEach(() => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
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
});
