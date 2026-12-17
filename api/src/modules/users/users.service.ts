import type {
  CursorPage,
  ListUsersQuery,
  UpdateUserInput,
  UserAdminDto,
} from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { toCursorPage } from '../../shared/cursor.js';
import { ForbiddenError, NotFoundError } from '../../shared/errors.js';
import { toUserAdminDto } from './users.mapper.js';
import type { UsersRepository } from './users.repository.js';

export class UsersService {
  constructor(
    private readonly db: Db,
    private readonly users: UsersRepository,
  ) {}

  async list(auth: AuthContext, query: ListUsersQuery): Promise<CursorPage<UserAdminDto>> {
    this.requireSuperAdmin(auth);
    const rows = await this.users.list(this.db, {
      q: query.q,
      cursor: query.cursor,
      limit: query.limit,
    });
    return toCursorPage(rows, query.limit, toUserAdminDto);
  }

  async get(auth: AuthContext, id: string): Promise<UserAdminDto> {
    this.requireSuperAdmin(auth);
    const user = await this.users.findById(this.db, id);
    if (!user) throw new NotFoundError('User');
    return toUserAdminDto(user);
  }

  async update(auth: AuthContext, id: string, input: UpdateUserInput): Promise<UserAdminDto> {
    this.requireSuperAdmin(auth);
    if (auth.userId === id && input.isActive === false) {
      throw new ForbiddenError('You cannot deactivate your own account');
    }
    if (auth.userId === id && input.platformRole === 'USER') {
      throw new ForbiddenError('You cannot demote your own account');
    }

    const existing = await this.users.findById(this.db, id);
    if (!existing) throw new NotFoundError('User');

    const user = await this.users.update(this.db, id, {
      firstName: input.firstName,
      lastName: input.lastName,
      isActive: input.isActive,
      platformRole: input.platformRole,
    });
    return toUserAdminDto(user);
  }

  private requireSuperAdmin(auth: AuthContext) {
    if (auth.platformRole !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Super admin access required');
    }
  }
}
