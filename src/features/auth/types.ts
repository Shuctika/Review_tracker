
export type UserRole = "manager" | "employee";

export interface Employee {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}
