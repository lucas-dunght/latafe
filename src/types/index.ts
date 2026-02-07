import type {
  Employee,
  User,
  EmployeeType,
  EmployeeStatus,
} from "@/generated/prisma/client";

export type { Employee, User, EmployeeType, EmployeeStatus };

export interface EmployeeWithUser extends Employee {
  user: User | null;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "BOSS" | "EMPLOYEE";
  employeeId: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  total?: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: EmployeeType;
  status?: EmployeeStatus;
}
