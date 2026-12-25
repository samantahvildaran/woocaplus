import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class SiteAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const domain = request.headers['x-site-url'];

    if (!domain) {
      throw new UnauthorizedException('Missing site url header');
    }

    return true;
  }
}
