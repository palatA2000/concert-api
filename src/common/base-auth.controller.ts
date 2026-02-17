import { UnauthorizedException } from '@nestjs/common';

export type RequestWithUserId = {
  user?: {
    sub?: number;
  };
};

export abstract class BaseAuthController {
  protected getUserId(request: RequestWithUserId): number {
    const userId = request.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return userId;
  }
}
