import { AccountStatus, RolePerson } from "../../generated/prisma/enums.js";

/** شکل کاربری که JwtStrategy برمی‌گرداند (req.user) */
export interface AuthUser {
  id: string;
  role: RolePerson;
  isActive: boolean;
  store?: { id: string; status: AccountStatus; isActive: boolean } | null;
}

export const isStaff = (u: Pick<AuthUser, 'role'>) => u.role === 'ADMIN' || u.role === 'SUPERADMIN';
