import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { SecurityService } from '../security.service';
import { PluginService } from '../../plugin/plugin.service';

@Injectable()
export class SignatureGuard implements CanActivate {
  constructor(
    private readonly securityService: SecurityService,
    private readonly pluginService: PluginService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const authHeader = request.headers['authorization'];
    if (!authHeader) {
      throw new UnauthorizedException('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const siteUrl = request.headers['x-site-url'];

    if (!siteUrl || Array.isArray(siteUrl)) {
      throw new UnauthorizedException('Missing site identity');
    }

    try {
      const tokenData = await this.pluginService.verifyToken(token, siteUrl);
      const userId = tokenData.user?.id;

      if (!userId) {
        throw new UnauthorizedException('Invalid plugin token');
      }

      // Rate limiting
      if (!this.securityService.checkRateLimit(userId)) {
        throw new HttpException(
          'Too many requests',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // Get token record to check if security is configured
      // Signing material must belong to the exact credential that was
      // presented and site-validated above. Looking up any active token for
      // the user could apply another site connection's policy or secret.
      const apiToken = await this.pluginService.getActiveTokenByValue(token);

      if (!apiToken || apiToken.userId !== userId) {
        throw new UnauthorizedException('Invalid plugin token');
      }

      // Only enforce security headers if secretKey is set
      if (apiToken?.secretKey) {
        const timestamp = request.headers['x-timestamp'];
        const nonce = request.headers['x-nonce'];
        const signature = request.headers['x-signature'];

        if (!timestamp || !nonce || !signature) {
          throw new UnauthorizedException('Missing security headers');
        }

        // Verify timestamp
        if (!this.securityService.verifyTimestamp(timestamp)) {
          throw new UnauthorizedException(
            'Request expired or invalid timestamp',
          );
        }

        // Verify nonce
        if (!(await this.securityService.verifyNonce(nonce, userId))) {
          throw new UnauthorizedException('Nonce already used');
        }

        // Verify signature
        const isValid = this.securityService.verifySignature(
          request.body,
          timestamp,
          nonce,
          signature,
          apiToken.secretKey,
          request.method,
          request.path,
        );
        if (!isValid) {
          throw new UnauthorizedException('Invalid signature');
        }
      }

      // Optional IP whitelist (حل مشکل undefined)
      if (apiToken) {
        const allowedIps = apiToken.allowedIps;
        if (allowedIps && allowedIps.length > 0) {
          const clientIp = request.ip || request.connection?.remoteAddress;
          if (!this.securityService.verifyIp(clientIp, allowedIps)) {
            throw new UnauthorizedException('IP not allowed');
          }
        }
      }

      return true;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new UnauthorizedException('Security verification failed');
    }
  }
}
