import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';

type RequestWithUser = {
  user?: {
    sub?: number;
    email?: string;
    role?: UserRole;
  };
};

@Injectable()
export class AdminRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const role = request.user?.role;

    if (role !== UserRole.ADMIN) {
      throw new ForbiddenException('Admin role required');
    }

    return true;
  }
}
