import { requestClient } from '#/api/request';

export namespace UserApi {
  export interface RoleInfo {
    roleId: string;
    roleName: string;
    roleCode: string;
  }

  /** 用户信息响应 */
  export interface UserInfoResult {
    userId: string;
    username: string;
    realName?: string;
    phone: string;
    email?: string;
    avatar?: string;
    status: number;
    tenantId: string;
    companyId?: string;
    departmentId?: string;
    roles: RoleInfo[];
    lastLoginAt?: string;
    lastLoginIp?: string;
    createdAt: string;
    updatedAt: string;
  }

  export interface CurrentUserInfoResult
    extends Omit<UserInfoResult, 'roles'> {
    avatar?: string;
    desc?: string;
    homePath?: string;
    roleDetails: RoleInfo[];
    roles: string[];
    token?: string;
  }

  /** 用户列表查询参数 */
  export interface QueryUserParams {
    page?: number;
    pageSize?: number;
    username?: string;
    realName?: string;
    phone?: string;
    email?: string;
    status?: number;
    departmentId?: string;
  }

  /** 用户列表响应 */
  export interface UserListResult {
    list: UserApi.UserInfoResult[];
    total: number;
    page: number;
    pageSize: number;
  }

  /** 创建用户参数 */
  export interface CreateUserParams {
    username: string;
    password: string;
    realName?: string;
    phone?: string;
    email?: string;
    status?: number;
    departmentId?: string;
    roleIds?: string[];
  }

  /** 更新用户参数 */
  export interface UpdateUserParams {
    realName?: string;
    phone?: string;
    email?: string;
    status?: number;
    departmentId?: string;
    roleIds?: string[];
  }
}

/**
 * 获取当前用户信息
 */
export async function getUserInfoApi() {
  return requestClient.get<UserApi.CurrentUserInfoResult>('/users/me/profile');
}

/**
 * 获取用户列表
 */
export async function getUserListApi(params: UserApi.QueryUserParams) {
  return requestClient.get<UserApi.UserListResult>('/users', { params });
}

/**
 * 获取用户详情
 */
export async function getUserDetailApi(userId: string) {
  return requestClient.get<UserApi.UserInfoResult>(`/users/${userId}`);
}

/**
 * 创建用户
 */
export async function createUserApi(data: UserApi.CreateUserParams) {
  return requestClient.post<UserApi.UserInfoResult>('/users', data);
}

/**
 * 更新用户
 */
export async function updateUserApi(userId: string, data: UserApi.UpdateUserParams) {
  return requestClient.put<UserApi.UserInfoResult>(`/users/${userId}`, data);
}

/**
 * 删除用户
 */
export async function deleteUserApi(userId: string) {
  return requestClient.delete(`/users/${userId}`);
}

/**
 * 修改密码
 */
export async function changePasswordApi(
  userId: string,
  data: { oldPassword: string; newPassword: string },
) {
  return requestClient.post(`/users/${userId}/change-password`, data);
}

/**
 * 重置密码
 */
export async function resetPasswordApi(userId: string, data: { newPassword: string }) {
  return requestClient.post(`/users/${userId}/reset-password`, data);
}

/**
 * 分配角色
 */
export async function assignRolesApi(userId: string, data: { roleIds: string[] }) {
  return requestClient.post(`/users/${userId}/assign-roles`, data);
}

/**
 * 获取用户角色
 */
export async function getUserRolesApi(userId: string) {
  return requestClient.get<{ roles: UserApi.RoleInfo[] }>(
    `/users/${userId}/roles`,
  );
}
