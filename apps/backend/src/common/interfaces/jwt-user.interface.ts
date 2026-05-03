export interface JwtPayloadUser {
  userId: string;
  username: string;
  tenantId: string;
  companyId?: string;
}
