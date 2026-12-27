import { AccountStatus, RolePerson } from "../../generated/prisma/enums.js";

/** شکل کاربری که JwtStrategy برمی‌گرداند (req.user) */
export interface AuthUser {
  id: string;
  role: RolePerson;
}

export const isStaff = (u: Pick<AuthUser, 'role'>) => u.role === 'ADMIN' || u.role === 'SUPERADMIN';
