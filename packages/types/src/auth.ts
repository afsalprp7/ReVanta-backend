import type { AdminRole, UserRole } from "@revanta/constants";

export interface AuthUser {
  id: string;
  email: string;
  roles: UserRole[];
}

export interface AuthAdmin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}
