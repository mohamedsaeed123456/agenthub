import type { CompanyDto, CompanyMemberDto, CompanyRole } from '../../contracts/index.js';

type CompanyRow = {
  id: string;
  name: string;
  description: string;
  website: string | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { members: number };
  members?: { role: CompanyRole }[];
};

export function toCompanyDto(company: CompanyRow, myRole: CompanyRole | null): CompanyDto {
  return {
    id: company.id,
    name: company.name,
    description: company.description,
    website: company.website,
    archivedAt: company.archivedAt?.toISOString() ?? null,
    createdAt: company.createdAt.toISOString(),
    updatedAt: company.updatedAt.toISOString(),
    myRole: myRole ?? company.members?.[0]?.role ?? null,
    memberCount: company._count.members,
  };
}

export function toCompanyMemberDto(row: {
  userId: string;
  role: CompanyRole;
  joinedAt: Date;
  user: { email: string; firstName: string; lastName: string };
}): CompanyMemberDto {
  return {
    userId: row.userId,
    email: row.user.email,
    firstName: row.user.firstName,
    lastName: row.user.lastName,
    role: row.role,
    joinedAt: row.joinedAt.toISOString(),
  };
}
