import { requestClient } from '#/api/request';

export namespace PermissionApi {
  /** 权限项 */
  export interface Permission {
    permissionId: string;
    permissionName: string;
    permissionCode: string;
    permissionType: number;
    resourceType?: number;
  }

  /** 角色 */
  export interface Role {
    roleId: string;
    roleName: string;
    roleCode: string;
    description?: string;
    status: number;
    tenantId: string;
    createdAt: string;
    updatedAt: string;
  }
}

/**
 * 获取当前用户的权限列表
 */
export async function getMyPermissionsApi() {
  return requestClient.get<PermissionApi.Permission[]>('/permission/my-permissions');
}

/**
 * 获取当前用户的权限码列表
 */
export async function getAccessCodesApi() {
  return requestClient.get<string[]>('/permission/my-permissions');
}