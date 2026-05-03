# 租户与组织架构模块设计文档

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:writing-plans to create implementation plan from this design.

**创建日期**: 2026-04-29
**设计方案**: 方案A - 渐进式实现
**预计工期**: 3周
**作者**: Claude Opus 4.6

---

## 一、设计目标

实现企业级多租户OA系统的租户管理和组织架构管理功能,包括:

1. **多租户数据隔离**: 确保不同租户的数据完全隔离,防止数据泄露
2. **组织架构管理**: 支持多级公司、部门树形结构
3. **用户组织关联**: 支持用户多部门、多岗位
4. **岗位职务体系**: 完整的岗位和职务管理

---

## 二、核心架构设计

### 2.1 多租户数据隔离架构

**三层防护机制**:

```
HTTP请求
    ↓
[租户中间件] - 提取并验证 x-tenant-id
    ↓
[租户拦截器] - 注入 AsyncLocalStorage 上下文
    ↓
[TypeORM订阅器] - 自动添加 WHERE tenant_id = ?
    ↓
业务逻辑处理
    ↓
响应返回
```

**安全保障**:
- 中间件层: 请求入口验证,拒绝无效租户ID
- 拦截器层: 上下文隔离,确保租户ID不被篡改
- 订阅器层: 数据库层面自动过滤,防止越权查询

### 2.2 组织架构树形结构

**采用路径枚举(Path Enumeration)方案**:

```typescript
{
  id: "123",
  name: "技术部",
  parentId: "100",
  path: "/100/123/",  // 路径字符串
  level: 2,           // 层级深度
  sort: 1             // 同级排序
}
```

**优势**:
- 查询所有子节点: `WHERE path LIKE '/100/%'`
- 查询父节点链: 解析 path 字段即可
- 移动节点: 更新节点及其子节点的 path

**数据库索引**:
- `idx_tenant_parent` (tenant_id, parent_id)
- `idx_path` (path) - 使用前缀索引

### 2.3 用户与组织关联设计

**多部门多岗位支持**:

```typescript
// 用户主体信息
User {
  primaryCompanyId: string;     // 主公司
  primaryDepartmentId: string;  // 主部门
}

// 用户部门关联(支持兼职)
UserDepartment {
  userId: string;
  departmentId: string;
  isPrimary: boolean;
}

// 用户岗位关联
UserPost {
  userId: string;
  postId: string;
  departmentId: string;  // 在哪个部门担任
}
```

---

## 三、数据库设计

### 3.1 租户表 (tenant)

```sql
CREATE TABLE tenant (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) UNIQUE NOT NULL COMMENT '租户ID(雪花ID)',
  tenant_name VARCHAR(100) NOT NULL COMMENT '租户名称',
  tenant_code VARCHAR(50) UNIQUE NOT NULL COMMENT '租户编码',
  status TINYINT DEFAULT 1 COMMENT '状态:1-启用,0-停用',
  package_id BIGINT COMMENT '套餐ID',
  expire_time DATETIME COMMENT '过期时间',
  contact_name VARCHAR(50) COMMENT '联系人',
  contact_phone VARCHAR(20) COMMENT '联系电话',
  contact_email VARCHAR(100) COMMENT '联系邮箱',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME COMMENT '软删除时间',
  INDEX idx_tenant_id (tenant_id),
  INDEX idx_status (status),
  INDEX idx_tenant_code (tenant_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='租户表';
```

### 3.2 公司表 (company)

```sql
CREATE TABLE company (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  company_id VARCHAR(50) UNIQUE NOT NULL COMMENT '公司ID',
  company_name VARCHAR(100) NOT NULL COMMENT '公司名称',
  company_code VARCHAR(50) COMMENT '公司编码',
  parent_id VARCHAR(50) COMMENT '父公司ID',
  path VARCHAR(500) COMMENT '路径:/parent_id/company_id/',
  level INT DEFAULT 1 COMMENT '层级',
  sort INT DEFAULT 0 COMMENT '排序',
  leader_id VARCHAR(50) COMMENT '负责人ID',
  status TINYINT DEFAULT 1 COMMENT '状态:1-启用,0-停用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  INDEX idx_tenant_id (tenant_id),
  INDEX idx_tenant_parent (tenant_id, parent_id),
  INDEX idx_path (path(255)),
  INDEX idx_company_id (company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公司表';
```

### 3.3 部门表 (department)

```sql
CREATE TABLE department (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  company_id VARCHAR(50) NOT NULL COMMENT '所属公司ID',
  department_id VARCHAR(50) UNIQUE NOT NULL COMMENT '部门ID',
  department_name VARCHAR(100) NOT NULL COMMENT '部门名称',
  department_code VARCHAR(50) COMMENT '部门编码',
  parent_id VARCHAR(50) COMMENT '父部门ID',
  path VARCHAR(500) COMMENT '路径:/parent_id/department_id/',
  level INT DEFAULT 1 COMMENT '层级',
  sort INT DEFAULT 0 COMMENT '排序',
  leader_id VARCHAR(50) COMMENT '部门负责人ID',
  status TINYINT DEFAULT 1 COMMENT '状态:1-启用,0-停用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  INDEX idx_tenant_company (tenant_id, company_id),
  INDEX idx_tenant_parent (tenant_id, parent_id),
  INDEX idx_path (path(255)),
  INDEX idx_department_id (department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='部门表';
```

### 3.4 职务表 (position)

```sql
CREATE TABLE position (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  position_id VARCHAR(50) UNIQUE NOT NULL COMMENT '职务ID',
  position_name VARCHAR(100) NOT NULL COMMENT '职务名称',
  position_code VARCHAR(50) COMMENT '职务编码',
  level INT COMMENT '职级',
  sort INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态:1-启用,0-停用',
  remark VARCHAR(500) COMMENT '备注',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  INDEX idx_tenant_id (tenant_id),
  INDEX idx_position_id (position_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='职务表';
```

### 3.5 岗位表 (post)

```sql
CREATE TABLE post (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  company_id VARCHAR(50) NOT NULL COMMENT '所属公司ID',
  post_id VARCHAR(50) UNIQUE NOT NULL COMMENT '岗位ID',
  post_name VARCHAR(100) NOT NULL COMMENT '岗位名称',
  post_code VARCHAR(50) COMMENT '岗位编码',
  position_id VARCHAR(50) COMMENT '关联职务ID',
  department_id VARCHAR(50) COMMENT '所属部门ID',
  sort INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态:1-启用,0-停用',
  remark VARCHAR(500) COMMENT '备注',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  INDEX idx_tenant_company (tenant_id, company_id),
  INDEX idx_department_id (department_id),
  INDEX idx_post_id (post_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='岗位表';
```

### 3.6 用户部门关联表 (user_department)

```sql
CREATE TABLE user_department (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  user_id VARCHAR(50) NOT NULL COMMENT '用户ID',
  department_id VARCHAR(50) NOT NULL COMMENT '部门ID',
  is_primary TINYINT DEFAULT 0 COMMENT '是否主部门:1-是,0-否',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tenant_user (tenant_id, user_id),
  INDEX idx_department_id (department_id),
  UNIQUE KEY uk_user_department (user_id, department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户部门关联表';
```

### 3.7 用户岗位关联表 (user_post)

```sql
CREATE TABLE user_post (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL COMMENT '租户ID',
  user_id VARCHAR(50) NOT NULL COMMENT '用户ID',
  post_id VARCHAR(50) NOT NULL COMMENT '岗位ID',
  department_id VARCHAR(50) NOT NULL COMMENT '部门ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tenant_user (tenant_id, user_id),
  INDEX idx_post_id (post_id),
  INDEX idx_department_id (department_id),
  UNIQUE KEY uk_user_post_dept (user_id, post_id, department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户岗位关联表';
```

---

## 四、核心功能设计

### 4.1 租户上下文管理

**AsyncLocalStorage 实现**:

```typescript
import { AsyncLocalStorage } from 'async_hooks';

export class TenantContext {
  private static storage = new AsyncLocalStorage<string>();

  static setTenantId(tenantId: string): void {
    this.storage.enterWith(tenantId);
  }

  static getTenantId(): string | undefined {
    return this.storage.getStore();
  }

  static clear(): void {
    this.storage.disable();
  }
}
```

**租户中间件**:

```typescript
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const tenantId = req.headers['x-tenant-id'] as string;

    if (!tenantId) {
      throw new UnauthorizedException('租户ID不能为空');
    }

    // 验证租户ID格式
    if (!/^\d+$/.test(tenantId)) {
      throw new UnauthorizedException('租户ID格式错误');
    }

    req['tenantId'] = tenantId;
    next();
  }
}
```

**租户拦截器**:

```typescript
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.tenantId;

    TenantContext.setTenantId(tenantId);

    return next.handle().pipe(
      tap(() => TenantContext.clear()),
      catchError((error) => {
        TenantContext.clear();
        throw error;
      })
    );
  }
}
```

### 4.2 TypeORM 自动过滤

**实体订阅器**:

```typescript
@EventSubscriber()
export class TenantSubscriber implements EntitySubscriberInterface {
  // 插入前自动注入租户ID
  beforeInsert(event: InsertEvent<any>) {
    if (event.entity.hasOwnProperty('tenantId')) {
      const tenantId = TenantContext.getTenantId();
      if (tenantId && !event.entity.tenantId) {
        event.entity.tenantId = tenantId;
      }
    }
  }

  // 更新前防止修改租户ID
  beforeUpdate(event: UpdateEvent<any>) {
    if (event.entity?.hasOwnProperty('tenantId')) {
      delete event.entity.tenantId;
    }
  }
}
```

**查询构建器扩展**:

```typescript
export function applyTenantFilter<T>(
  qb: SelectQueryBuilder<T>,
  alias: string = 'entity'
): SelectQueryBuilder<T> {
  const tenantId = TenantContext.getTenantId();
  if (tenantId) {
    qb.andWhere(`${alias}.tenantId = :tenantId`, { tenantId });
  }
  return qb;
}
```

### 4.3 树形结构操作

**路径计算**:

```typescript
export class TreePathUtil {
  // 生成路径
  static generatePath(parentPath: string | null, nodeId: string): string {
    if (!parentPath) {
      return `/${nodeId}/`;
    }
    return `${parentPath}${nodeId}/`;
  }

  // 计算层级
  static calculateLevel(path: string): number {
    return path.split('/').filter(p => p).length;
  }

  // 获取父节点链
  static getParentIds(path: string): string[] {
    return path.split('/').filter(p => p);
  }

  // 更新子节点路径
  static updateChildrenPath(
    oldPath: string,
    newPath: string,
    childPath: string
  ): string {
    return childPath.replace(oldPath, newPath);
  }
}
```

**树形查询服务**:

```typescript
@Injectable()
export class TreeService<T extends { path: string }> {
  // 查询所有子节点
  async findChildren(
    repository: Repository<T>,
    parentPath: string
  ): Promise<T[]> {
    return await repository
      .createQueryBuilder('entity')
      .where('entity.path LIKE :path', { path: `${parentPath}%` })
      .andWhere('entity.path != :parentPath', { parentPath })
      .getMany();
  }

  // 查询直接子节点
  async findDirectChildren(
    repository: Repository<T>,
    parentId: string
  ): Promise<T[]> {
    return await repository.find({
      where: { parentId } as any,
    });
  }

  // 移动节点
  async moveNode(
    repository: Repository<T>,
    nodeId: string,
    newParentId: string
  ): Promise<void> {
    const node = await repository.findOne({ where: { id: nodeId } as any });
    const newParent = await repository.findOne({ where: { id: newParentId } as any });

    const oldPath = node.path;
    const newPath = TreePathUtil.generatePath(newParent?.path, nodeId);

    // 更新当前节点
    await repository.update(nodeId, {
      parentId: newParentId,
      path: newPath,
      level: TreePathUtil.calculateLevel(newPath),
    } as any);

    // 更新所有子节点
    const children = await this.findChildren(repository, oldPath);
    for (const child of children) {
      const updatedPath = TreePathUtil.updateChildrenPath(
        oldPath,
        newPath,
        child.path
      );
      await repository.update(child.id, {
        path: updatedPath,
        level: TreePathUtil.calculateLevel(updatedPath),
      } as any);
    }
  }
}
```

### 4.4 用户组织关联管理

**用户部门服务**:

```typescript
@Injectable()
export class UserDepartmentService {
  constructor(
    @InjectRepository(UserDepartment)
    private userDeptRepo: Repository<UserDepartment>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  // 设置用户部门
  async assignDepartments(
    userId: string,
    departmentIds: string[],
    primaryDepartmentId: string,
    tenantId: string
  ): Promise<void> {
    // 删除旧关联
    await this.userDeptRepo.delete({ userId });

    // 创建新关联
    const relations = departmentIds.map(deptId => ({
      tenantId,
      userId,
      departmentId: deptId,
      isPrimary: deptId === primaryDepartmentId ? 1 : 0,
    }));

    await this.userDeptRepo.save(relations);

    // 更新用户主部门
    await this.userRepo.update(userId, {
      primaryDepartmentId,
    });
  }

  // 查询用户所有部门
  async findUserDepartments(userId: string): Promise<UserDepartment[]> {
    return await this.userDeptRepo.find({
      where: { userId },
      relations: ['department'],
    });
  }

  // 查询部门所有用户
  async findDepartmentUsers(departmentId: string): Promise<User[]> {
    const relations = await this.userDeptRepo.find({
      where: { departmentId },
      relations: ['user'],
    });
    return relations.map(r => r.user);
  }
}
```

---

## 五、API 接口设计

### 5.1 租户管理接口

```typescript
// POST /api/tenant - 创建租户
CreateTenantDto {
  tenantName: string;
  tenantCode: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
}

// GET /api/tenant/:tenantId - 查询租户详情
// GET /api/tenant - 查询租户列表
// PUT /api/tenant/:tenantId - 更新租户
// DELETE /api/tenant/:tenantId - 删除租户(软删除)
```

### 5.2 公司管理接口

```typescript
// POST /api/company - 创建公司
CreateCompanyDto {
  companyName: string;
  companyCode?: string;
  parentId?: string;
  leaderId?: string;
  sort?: number;
}

// GET /api/company/:companyId - 查询公司详情
// GET /api/company - 查询公司列表
// GET /api/company/:companyId/tree - 查询公司树
// GET /api/company/:companyId/children - 查询子公司
// PUT /api/company/:companyId - 更新公司
// PUT /api/company/:companyId/move - 移动公司
// DELETE /api/company/:companyId - 删除公司
```

### 5.3 部门管理接口

```typescript
// POST /api/department - 创建部门
CreateDepartmentDto {
  companyId: string;
  departmentName: string;
  departmentCode?: string;
  parentId?: string;
  leaderId?: string;
  sort?: number;
}

// GET /api/department/:departmentId - 查询部门详情
// GET /api/department - 查询部门列表
// GET /api/department/:departmentId/tree - 查询部门树
// GET /api/department/:departmentId/users - 查询部门用户
// PUT /api/department/:departmentId - 更新部门
// PUT /api/department/:departmentId/move - 移动部门
// DELETE /api/department/:departmentId - 删除部门
```

### 5.4 岗位职务接口

```typescript
// POST /api/position - 创建职务
// POST /api/post - 创建岗位
// GET /api/position - 查询职务列表
// GET /api/post - 查询岗位列表
// PUT /api/position/:positionId - 更新职务
// PUT /api/post/:postId - 更新岗位
// DELETE /api/position/:positionId - 删除职务
// DELETE /api/post/:postId - 删除岗位
```

### 5.5 用户组织关联接口

```typescript
// POST /api/user/:userId/departments - 设置用户部门
AssignDepartmentsDto {
  departmentIds: string[];
  primaryDepartmentId: string;
}

// POST /api/user/:userId/posts - 设置用户岗位
AssignPostsDto {
  posts: Array<{
    postId: string;
    departmentId: string;
  }>;
}

// GET /api/user/:userId/departments - 查询用户部门
// GET /api/user/:userId/posts - 查询用户岗位
```

---

## 六、实现步骤

### 阶段1: 租户基础模块 (第1周)

**任务清单**:
1. 创建租户实体和DTO
2. 实现租户CRUD服务
3. 实现租户中间件
4. 实现租户拦截器
5. 实现TypeORM订阅器
6. 创建租户控制器和API
7. 编写单元测试

**验收标准**:
- 租户CRUD功能正常
- 多租户数据隔离生效
- 单元测试覆盖率>80%

### 阶段2: 公司管理模块 (第1周)

**任务清单**:
1. 创建公司实体和DTO
2. 实现树形结构服务
3. 实现公司CRUD服务
4. 实现路径自动计算
5. 实现公司移动功能
6. 创建公司控制器和API
7. 编写单元测试

**验收标准**:
- 公司树形结构正常
- 公司移动功能正常
- 路径计算准确

### 阶段3: 部门管理模块 (第2周)

**任务清单**:
1. 创建部门实体和DTO
2. 实现部门CRUD服务
3. 实现部门树形结构
4. 实现部门移动功能
5. 创建部门控制器和API
6. 编写单元测试

**验收标准**:
- 部门树形结构正常
- 部门与公司关联正确
- 部门负责人功能正常

### 阶段4: 用户扩展模块 (第2周)

**任务清单**:
1. 扩展用户实体(添加主公司、主部门字段)
2. 创建用户部门关联表
3. 实现用户部门关联服务
4. 实现用户部门查询
5. 更新用户控制器API
6. 编写单元测试

**验收标准**:
- 用户多部门功能正常
- 主部门设置正确
- 部门用户查询正常

### 阶段5: 岗位职务模块 (第3周)

**任务清单**:
1. 创建职务实体和DTO
2. 创建岗位实体和DTO
3. 创建用户岗位关联表
4. 实现岗位职务CRUD服务
5. 实现用户岗位关联服务
6. 创建控制器和API
7. 编写单元测试

**验收标准**:
- 岗位职务管理正常
- 用户岗位关联正确
- 岗位与部门关联正确

---

## 七、测试策略

### 7.1 单元测试

**租户隔离测试**:
```typescript
describe('TenantMiddleware', () => {
  it('should extract tenant id from header', () => {
    const req = { headers: { 'x-tenant-id': '123' } };
    middleware.use(req, res, next);
    expect(req['tenantId']).toBe('123');
  });

  it('should throw error when tenant id is missing', () => {
    const req = { headers: {} };
    expect(() => middleware.use(req, res, next))
      .toThrow('租户ID不能为空');
  });
});
```

**树形结构测试**:
```typescript
describe('TreeService', () => {
  it('should find all children', async () => {
    const children = await treeService.findChildren(repo, '/1/');
    expect(children.length).toBeGreaterThan(0);
    expect(children.every(c => c.path.startsWith('/1/'))).toBe(true);
  });

  it('should move node correctly', async () => {
    await treeService.moveNode(repo, '3', '2');
    const node = await repo.findOne({ where: { id: '3' } });
    expect(node.parentId).toBe('2');
    expect(node.path).toContain('/2/3/');
  });
});
```

### 7.2 集成测试

**端到端测试**:
```typescript
describe('Organization E2E', () => {
  it('should create complete organization structure', async () => {
    // 1. 创建租户
    const tenant = await request(app)
      .post('/api/tenant')
      .send({ tenantName: '测试公司', tenantCode: 'TEST' });

    // 2. 创建公司
    const company = await request(app)
      .post('/api/company')
      .set('x-tenant-id', tenant.body.data.tenantId)
      .send({ companyName: '总公司' });

    // 3. 创建部门
    const dept = await request(app)
      .post('/api/department')
      .set('x-tenant-id', tenant.body.data.tenantId)
      .send({
        companyId: company.body.data.companyId,
        departmentName: '技术部'
      });

    // 4. 验证数据隔离
    const otherTenantDepts = await request(app)
      .get('/api/department')
      .set('x-tenant-id', 'other-tenant-id');

    expect(otherTenantDepts.body.data).not.toContainEqual(
      expect.objectContaining({ departmentId: dept.body.data.departmentId })
    );
  });
});
```

---

## 八、风险与应对

### 8.1 技术风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|---------|
| 租户隔离失效 | 高 | 低 | 三层防护+严格测试 |
| 树形结构性能问题 | 中 | 中 | 路径索引+缓存优化 |
| 并发更新冲突 | 中 | 中 | 乐观锁+事务隔离 |

### 8.2 业务风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|---------|
| 组织架构频繁调整 | 中 | 高 | 支持批量操作+历史记录 |
| 用户多部门复杂度 | 中 | 中 | 清晰的主部门概念 |
| 岗位职务混淆 | 低 | 中 | 明确概念+文档说明 |

---

## 九、性能优化

### 9.1 数据库优化

**索引策略**:
- 租户ID必建索引
- 路径字段使用前缀索引
- 父节点ID建立组合索引
- 查询频繁字段建立索引

**查询优化**:
```typescript
// 使用索引查询
const departments = await this.deptRepo
  .createQueryBuilder('dept')
  .where('dept.tenantId = :tenantId', { tenantId })
  .andWhere('dept.path LIKE :path', { path: `${parentPath}%` })
  .orderBy('dept.sort', 'ASC')
  .getMany();
```

### 9.2 缓存策略

**Redis缓存**:
```typescript
// 缓存组织架构树
const cacheKey = `org:tree:${tenantId}:${companyId}`;
let tree = await redis.get(cacheKey);

if (!tree) {
  tree = await this.buildOrgTree(companyId);
  await redis.setex(cacheKey, 3600, JSON.stringify(tree));
}
```

---

## 十、总结

本设计文档详细描述了租户与组织架构模块的实现方案,包括:

1. **多租户隔离**: 三层防护机制确保数据安全
2. **树形结构**: 路径枚举方案实现高效查询
3. **用户关联**: 支持多部门多岗位灵活配置
4. **API设计**: RESTful风格,清晰易用
5. **测试策略**: 单元测试+集成测试保证质量
6. **性能优化**: 索引+缓存提升性能

**预计交付时间**: 3周

**下一步**: 使用 superpowers:writing-plans 创建详细实现计划

---

**文档版本**: V1.0
**创建日期**: 2026-04-29
**作者**: Claude Opus 4.6
