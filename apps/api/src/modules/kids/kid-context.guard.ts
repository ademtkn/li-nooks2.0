import { Id } from "@linooks/contracts";
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { KidAuthenticatedRequest } from "./kid-context.decorator";
import { KidPinService } from "./kid-pin.service";
import { KidsService } from "./kids.service";

@Injectable()
export class KidContextGuard implements CanActivate {
  constructor(
    @Inject(KidsService) private readonly kids: KidsService,
    @Inject(KidPinService) private readonly pins: KidPinService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<KidAuthenticatedRequest>();
    if (!request.auth || request.auth.user.role !== "parent") throw new ForbiddenException();
    const header = request.headers["x-kid-id"];
    if (typeof header !== "string" || !/^[1-9]\d*$/.test(header)) throw new ForbiddenException();
    const id = Number(header);
    if (!Number.isSafeInteger(id) || id > 2_147_483_647 || !Id.safeParse(id).success)
      throw new ForbiddenException();
    const kid = await this.kids.assertOwned(id, request.auth);
    await this.pins.assertVerified(kid, request.auth);
    request.kid = kid;
    return true;
  }
}
