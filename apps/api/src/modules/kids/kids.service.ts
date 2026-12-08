import {
  type CreateKidRequest,
  KidProfile,
  type Pagination,
  type UpdateKidRequest,
  listResponse,
} from "@linooks/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import type { AuthPrincipal } from "../auth/auth.service";
import { PasswordService } from "../auth/password.service";
import { MediaService } from "../media/media.service";
import { type KidChanges, KidsRepo } from "./kids.repo";

@Injectable()
export class KidsService {
  constructor(
    @Inject(KidsRepo) private readonly repo: KidsRepo,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  assertParent(principal: AuthPrincipal): void {
    if (principal.user.role !== "parent") throw new ForbiddenException();
  }

  async assertOwned(kidId: number, principal: AuthPrincipal): Promise<KidRecord> {
    this.assertParent(principal);
    if (!Number.isSafeInteger(kidId) || kidId < 1 || kidId > 2_147_483_647)
      throw new BadRequestException();
    const kid = await this.repo.findOwned(kidId, principal.user.id);
    if (!kid) throw new NotFoundException();
    return kid;
  }

  async list(principal: AuthPrincipal, page: Pagination) {
    this.assertParent(principal);
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset > 2_147_483_647) throw new BadRequestException();
    const result = await this.repo.list(principal.user.id, page);
    return listResponse(KidProfile).parse({
      data: result.data.map((row) => this.toProfile(row)),
      meta: { ...page, total: result.total, totalPages: Math.ceil(result.total / page.perPage) },
    });
  }

  async create(
    input: CreateKidRequest,
    principal: AuthPrincipal,
    ip?: string,
  ): Promise<KidProfile> {
    this.assertParent(principal);
    const fields = await this.resolveFields(input);
    const levelId = fields.levelId ?? (await this.repo.findLevel("L1"))?.id;
    if (levelId === undefined) throw new BadRequestException();
    const id = await this.repo.create(
      {
        ...fields,
        parentId: principal.user.id,
        name: input.name,
        birthYear: input.birthYear,
        levelId,
        pinHash: await this.passwords.hash(input.pin),
      },
      ip,
    );
    return this.toProfile(await this.repo.profile(id, principal.user.id));
  }

  async update(
    id: number,
    input: UpdateKidRequest,
    principal: AuthPrincipal,
    ip?: string,
  ): Promise<void> {
    await this.assertOwned(id, principal);
    const changes = await this.resolveFields(input);
    if (input.pin !== undefined) changes.pinHash = await this.passwords.hash(input.pin);
    await this.repo.update(id, principal.user.id, changes, ip);
  }

  private async resolveFields(input: UpdateKidRequest): Promise<KidChanges> {
    const changes: KidChanges = {};
    if (input.name !== undefined) changes.name = input.name;
    if (input.birthYear !== undefined) changes.birthYear = input.birthYear;
    if (input.levelCode !== undefined) {
      const level = await this.repo.findLevel(input.levelCode);
      if (!level) throw new BadRequestException();
      changes.levelId = level.id;
    }
    if (input.avatarId !== undefined) {
      if (!Number.isSafeInteger(input.avatarId) || input.avatarId > 2_147_483_647)
        throw new BadRequestException();
      const avatar = await this.repo.findAvatar(input.avatarId);
      if (!avatar) throw new BadRequestException();
      // Paid ownership is introduced with the store; arbitrary paid IDs cannot equip items.
      if (avatar.price !== 0) throw new ForbiddenException();
      changes.avatarId = avatar.id;
    }
    if (input.classCode !== undefined) {
      if (input.classCode && !(await this.repo.findClass(input.classCode)))
        throw new BadRequestException();
      // A class code is only a hint. Enrollment still requires teacher approval.
      changes.classCode = input.classCode || null;
    }
    return changes;
  }

  private toProfile(row: Awaited<ReturnType<KidsRepo["profile"]>>): KidProfile {
    return KidProfile.parse({
      id: row.kid.id,
      name: row.kid.name,
      avatarUrl: this.media.signNullable(row.avatarKey),
      wallpaperUrl: this.media.signNullable(row.wallpaperKey),
      birthYear: row.kid.birthYear,
      levelCode: row.levelCode,
      classCode: row.kid.classCode,
      coins: row.kid.coinsBalance,
      streakDays: row.streakDays ?? 0,
      createdAt: row.kid.createdAt.toISOString(),
    });
  }
}
