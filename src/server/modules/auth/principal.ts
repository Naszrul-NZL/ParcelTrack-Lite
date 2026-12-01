import 'server-only';
import type { Principal } from '@/shared/schemas';
import type { Role } from '@/shared/constants';
import { AppError } from '@/server/core/errors';
export type AuthContext = Principal & {sessionVersion:number};
export function requireRole(principal: AuthContext, ...roles: Role[]) {
  if (!roles.includes(principal.role)) throw new AppError('FORBIDDEN');
  if (principal.mustChangePassword) throw new AppError('PASSWORD_CHANGE_REQUIRED');
  return principal;
}
