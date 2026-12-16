import type { UserAdminDto, UserDto } from '../../contracts/index.js';
import type { User } from '../../generated/prisma/client.js';

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    platformRole: user.platformRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toUserAdminDto(user: User): UserAdminDto {
  return {
    ...toUserDto(user),
    isActive: user.isActive,
  };
}
