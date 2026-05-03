import { requestClient } from '#/api/request';

export namespace MenuApi {
  /** 菜单项 */
  export interface MenuItem {
    menuId: string;
    menuName: string;
    menuCode: string;
    menuType: 'BUTTON' | 'DIRECTORY' | 'MENU';
    menuPath: string;
    componentPath?: string;
    icon?: string;
    sortOrder: number;
    isExternal: number;
    isCache: number;
    isVisible: number;
    permissionCode?: string;
    children?: MenuItem[];
  }
}

/**
 * 获取当前用户的菜单树
 */
export async function getMyMenusApi() {
  return requestClient.get<MenuApi.MenuItem[]>('/menu/tree/my');
}

/**
 * 获取所有菜单列表(管理用)
 */
export async function getAllMenusApi() {
  return requestClient.get<MenuApi.MenuItem[]>('/menu');
}

/**
 * 获取菜单树(管理用)
 */
export async function getMenuTreeApi() {
  return requestClient.get<MenuApi.MenuItem[]>('/menu/tree/all');
}

/**
 * 获取菜单详情
 */
export async function getMenuDetailApi(menuId: string) {
  return requestClient.get<MenuApi.MenuItem>(`/menu/${menuId}`);
}

/**
 * 获取菜单路径面包屑
 */
export async function getMenuPathApi(menuId: string) {
  return requestClient.get<string[]>(`/menu/${menuId}/path`);
}
