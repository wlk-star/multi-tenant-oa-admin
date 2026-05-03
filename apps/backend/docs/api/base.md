# 多租户 OA 系统 API 文档

## 基础信息

- **Base URL**: `http://localhost:36000`
- **认证方式**: JWT Bearer Token
- **租户隔离**: 请求头 `x-tenant-id` 标识租户

---

## 一、认证模块 (Auth)

### 1.1 用户登录
```
POST /auth/login
Header: x-tenant-id: {tenantId}
```

**请求体:**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "expiresIn": 7200,
  "user": {
    "id": "string",
    "username": "string",
    "phone": "string",
    "email": "string"
  }
}
```

---

### 1.2 刷新Token
```
POST /auth/refresh
Header: Authorization: Bearer {refreshToken}
```

**响应:**
```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "expiresIn": 7200
}
```

---

### 1.3 登出
```
POST /auth/logout
Header: Authorization: Bearer {accessToken}
```

**响应:**
```json
{ "message": "登出成功" }
```

---

## 二、用户模块 (User)

**前缀**: `/users`
**认证**: JWT Bearer Token

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /me/profile | 获取当前用户信息 | 无 |
| POST | / | 创建用户 | 需认证 |
| GET | / | 获取用户列表 | 需认证 |
| GET | /:userId | 获取用户详情 | 需认证 |
| PUT | /:userId | 更新用户 | 需认证 |
| DELETE | /:userId | 删除用户 | 需认证 |
| POST | /:userId/change-password | 修改密码 | 需认证 |
| POST | /:userId/reset-password | 重置密码 | 需认证 |
| POST | /:userId/assign-roles | 分配角色 | 需认证 |
| GET | /:userId/roles | 获取用户角色 | 需认证 |

### 请求/响应示例

**创建用户 POST /users**
```json
{
  "username": "zhangsan",
  "password": "123456",
  "realName": "张三",
  "phone": "13800138000",
  "email": "zhangsan@example.com",
  "gender": 1,
  "departmentId": "dept_001",
  "position": "开发工程师",
  "roleIds": ["role_001"]
}
```

**用户响应 UserResponseDto:**
```json
{
  "id": "string",
  "tenantId": "string",
  "companyId": "string",
  "userId": "string",
  "username": "string",
  "realName": "string",
  "phone": "string",
  "email": "string",
  "gender": 0 | 1 | 2,
  "avatar": "string",
  "departmentId": "string",
  "position": "string",
  "status": 0 | 1,
  "lastLoginAt": "2026-05-02T10:00:00Z",
  "lastLoginIp": "string",
  "createdAt": "2026-05-02T10:00:00Z",
  "updatedAt": "2026-05-02T10:00:00Z",
  "roles": [
    { "roleId": "string", "roleName": "string", "roleCode": "string" }
  ]
}
```

**用户列表响应 UserListResponseDto:**
```json
{
  "list": [UserResponseDto],
  "total": 100,
  "page": 1,
  "pageSize": 10
}
```

---

## 三、菜单模块 (Menu)

**前缀**: `/menu`
**认证**: JWT Bearer Token + Permission Guard

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| POST | / | 创建菜单 | system:menu:create |
| PUT | /:menuId | 更新菜单 | system:menu:update |
| DELETE | /:menuId | 删除菜单 | system:menu:delete |
| GET | / | 获取所有菜单 | system:menu:list |
| GET | /:menuId | 获取菜单详情 | system:menu:view |
| GET | /tree/all | 获取菜单树 | system:menu:tree |
| GET | /tree/my | 获取当前用户菜单树 | 无 |
| GET | /:menuId/path | 获取菜单路径 | 无 |

### CreateMenuDto / UpdateMenuDto:
```json
{
  "menuName": "string",
  "menuCode": "string",
  "menuType": "DIRECTORY | MENU | BUTTON",
  "parentId": "string (optional)",
  "menuPath": "string (optional)",
  "componentPath": "string (optional)",
  "icon": "string (optional)",
  "sortOrder": 1,
  "isExternal": 0 | 1,
  "isCache": 0 | 1,
  "isVisible": 0 | 1,
  "permissionCode": "string (optional)"
}
```

**MenuTreeDto (树形结构):**
```json
{
  "menuId": "string",
  "menuName": "string",
  "menuCode": "string",
  "menuType": "DIRECTORY | MENU | BUTTON",
  "menuPath": "string",
  "componentPath": "string",
  "icon": "string",
  "sortOrder": 1,
  "isExternal": 0,
  "isCache": 0,
  "isVisible": 0,
  "permissionCode": "string",
  "children": [MenuTreeDto]
}
```

---

## 四、权限模块 (Permission)

**前缀**: `/permission`
**认证**: JWT Bearer Token + Permission Guard

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | /my-permissions | 获取当前用户权限 | 无 |
| POST | /role | 创建角色 | system:role:create |
| POST | /role/assign-permissions | 为角色分配权限 | system:role:assign |
| POST | /user/assign-roles | 为用户分配角色 | system:user:assign-role |

### 请求体示例

**创建角色 POST /permission/role:**
```json
{
  "roleName": "管理员",
  "roleCode": "admin",
  "description": "系统管理员角色"
}
```

**分配权限 POST /permission/role/assign-permissions:**
```json
{
  "roleId": "string",
  "permissionIds": ["perm_001", "perm_002"]
}
```

**分配角色 POST /permission/user/assign-roles:**
```json
{
  "userId": "string",
  "roleIds": ["role_001", "role_002"]
}
```

---

## 通用响应格式

**成功:**
```json
{ "message": "操作成功" }
```

**错误:**
```json
{
  "statusCode": 400,
  "message": "错误描述",
  "error": "Bad Request"
}
```

---

## HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权/Token过期 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |