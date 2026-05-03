# 租户与组织架构模块 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在当前 NestJS 后端中实现租户管理、租户隔离、公司/部门树、职务/岗位，以及用户多部门多岗位关联。

**Architecture:** 保持当前仓库的扁平模块布局 `src/modules/<name>`，不引入大范围重构。读操作继续显式传递 `tenantId` 做服务层过滤；写操作使用 `TenantContext` + `TenantInterceptor` + `TenantSubscriber` 自动补齐/锁定 `tenantId`，并复用现有 `User.companyId`、`User.departmentId` 作为用户主公司/主部门字段。

**Tech Stack:** NestJS 11, TypeORM 0.3, MySQL, class-validator, AsyncLocalStorage, Jest

---

## 开始前先读这些文件

- `src/app.module.ts`
- `src/main.ts`
- `src/config/database.config.ts`
- `src/common/decorators/user.decorator.ts`
- `src/modules/user/entities/user.entity.ts`
- `src/modules/user/user.controller.ts`
- `src/modules/user/user.service.ts`
- `src/modules/menu/menu.service.ts`
- `test/app.e2e-spec.ts`

## 执行约束

- 在专用 worktree 中执行这份计划。
- 不要把新模块塞进 `src/modules/organization/**`，沿用当前仓库的扁平目录风格。
- 不要顺手重构现有 `auth` / `menu` / `user` 的旧逻辑，只改完成该功能所需的最小范围。
- 当前项目没有迁移体系，开发阶段按现状继续依赖 TypeORM `synchronize`；不要额外引入 migration 框架。
- 所有新的列表/详情/更新/删除服务方法都必须显式接收 `tenantId` 并写入查询条件。
- 用户主公司、主部门直接复用现有 `User.companyId`、`User.departmentId`，不要再新增 `primaryCompanyId`、`primaryDepartmentId` 字段。

---

### Task 1: 建立租户上下文与请求取值入口

**Files:**
- Create: `src/common/context/tenant.context.ts`
- Create: `src/common/context/tenant.context.spec.ts`
- Modify: `src/common/decorators/user.decorator.ts`

**Step 1: 写失败测试**

```typescript
// src/common/context/tenant.context.spec.ts
import { TenantContext } from './tenant.context';

describe('TenantContext', () => {
  afterEach(() => TenantContext.clear());

  it('sets and gets tenant id', () => {
    TenantContext.setTenantId('t_1001');
    expect(TenantContext.getTenantId()).toBe('t_1001');
  });

  it('clears tenant id', () => {
    TenantContext.setTenantId('t_1001');
    TenantContext.clear();
    expect(TenantContext.getTenantId()).toBeUndefined();
  });
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/common/context/tenant.context.spec.ts`
Expected: FAIL with module not found for `tenant.context`

**Step 3: 写最小实现**

```typescript
// src/common/context/tenant.context.ts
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

**Step 4: 调整租户装饰器优先级**

```typescript
// src/common/decorators/user.decorator.ts
return (
  request.user?.tenantId ||
  request.tenantId ||
  request.headers['x-tenant-id']
);
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/common/context/tenant.context.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/common/context/tenant.context.ts src/common/context/tenant.context.spec.ts src/common/decorators/user.decorator.ts
git commit -m "feat: add tenant request context"
```

---

### Task 2: 建立租户拦截器和写入保护订阅器

**Files:**
- Create: `src/common/interceptors/tenant.interceptor.ts`
- Create: `src/common/interceptors/tenant.interceptor.spec.ts`
- Create: `src/common/subscribers/tenant.subscriber.ts`
- Create: `src/common/subscribers/tenant.subscriber.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/common/interceptors/tenant.interceptor.spec.ts
import { of } from 'rxjs';
import { TenantInterceptor } from './tenant.interceptor';
import { TenantContext } from '../context/tenant.context';

describe('TenantInterceptor', () => {
  it('loads tenant id from request into context', (done) => {
    const interceptor = new TenantInterceptor();
    const request = { user: { tenantId: 't_1001' } };
    const context: any = {
      switchToHttp: () => ({ getRequest: () => request }),
    };
    const next: any = { handle: () => of('ok') };

    interceptor.intercept(context, next).subscribe(() => {
      expect(TenantContext.getTenantId()).toBeUndefined();
      done();
    });
  });
});
```

```typescript
// src/common/subscribers/tenant.subscriber.spec.ts
import { DataSource } from 'typeorm';
import { TenantSubscriber } from './tenant.subscriber';
import { TenantContext } from '../context/tenant.context';

describe('TenantSubscriber', () => {
  it('fills tenantId before insert when missing', () => {
    TenantContext.setTenantId('t_1001');
    const subscriber = new TenantSubscriber({ subscribers: [] } as unknown as DataSource);
    const event: any = { entity: { tenantId: undefined } };
    subscriber.beforeInsert(event);
    expect(event.entity.tenantId).toBe('t_1001');
    TenantContext.clear();
  });
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/common/interceptors/tenant.interceptor.spec.ts src/common/subscribers/tenant.subscriber.spec.ts`
Expected: FAIL with module not found

**Step 3: 写最小实现**

```typescript
// src/common/interceptors/tenant.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { TenantContext } from '../context/tenant.context';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.user?.tenantId || request.tenantId || request.headers['x-tenant-id'];

    if (tenantId) {
      TenantContext.setTenantId(tenantId);
    }

    return next.handle().pipe(finalize(() => TenantContext.clear()));
  }
}
```

```typescript
// src/common/subscribers/tenant.subscriber.ts
import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from 'typeorm';
import { TenantContext } from '../context/tenant.context';

@Injectable()
@EventSubscriber()
export class TenantSubscriber implements EntitySubscriberInterface {
  constructor(dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  beforeInsert(event: InsertEvent<any>): void {
    if (!event.entity || !('tenantId' in event.entity)) return;
    if (event.entity.tenantId) return;

    const tenantId = TenantContext.getTenantId();
    if (tenantId) {
      event.entity.tenantId = tenantId;
    }
  }

  beforeUpdate(event: UpdateEvent<any>): void {
    if (!event.entity || !('tenantId' in event.entity)) return;
    delete event.entity.tenantId;
  }
}
```

**Step 4: 在 `AppModule` 中全局注册**

```typescript
// src/app.module.ts
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TenantInterceptor } from './common/interceptors/tenant.interceptor';
import { TenantSubscriber } from './common/subscribers/tenant.subscriber';

providers: [
  AppService,
  TenantSubscriber,
  {
    provide: APP_GUARD,
    useClass: JwtAuthGuard,
  },
  {
    provide: APP_INTERCEPTOR,
    useClass: TenantInterceptor,
  },
]
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/common/interceptors/tenant.interceptor.spec.ts src/common/subscribers/tenant.subscriber.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/common/interceptors/tenant.interceptor.ts src/common/interceptors/tenant.interceptor.spec.ts src/common/subscribers/tenant.subscriber.ts src/common/subscribers/tenant.subscriber.spec.ts src/app.module.ts
git commit -m "feat: wire tenant interceptor and subscriber"
```

---

### Task 3: 实现租户管理模块

**Files:**
- Create: `src/modules/tenant/entities/tenant.entity.ts`
- Create: `src/modules/tenant/dto/tenant.dto.ts`
- Create: `src/modules/tenant/tenant.service.ts`
- Create: `src/modules/tenant/tenant.controller.ts`
- Create: `src/modules/tenant/tenant.module.ts`
- Create: `src/modules/tenant/tenant.service.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/tenant/tenant.service.spec.ts
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TenantService } from './tenant.service';
import { Tenant } from './entities/tenant.entity';

describe('TenantService', () => {
  it('creates tenant with generated tenantId', async () => {
    const repo = {
      create: jest.fn((payload) => payload),
      save: jest.fn(async (payload) => payload),
      findOne: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TenantService,
        { provide: getRepositoryToken(Tenant), useValue: repo },
      ],
    }).compile();

    const service = moduleRef.get(TenantService);
    const result = await service.create({ tenantName: '租户A', tenantCode: 'TENANT_A' });
    expect(result.tenantName).toBe('租户A');
    expect(result.tenantId).toBeDefined();
  });
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/tenant/tenant.service.spec.ts`
Expected: FAIL with module not found

**Step 3: 写最小实现**

```typescript
// src/modules/tenant/entities/tenant.entity.ts
@Entity('tenant')
export class Tenant {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ name: 'tenant_id', length: 50, unique: true }) @Index() tenantId: string;
  @Column({ name: 'tenant_name', length: 100 }) tenantName: string;
  @Column({ name: 'tenant_code', length: 50, unique: true }) @Index() tenantCode: string;
  @Column({ type: 'tinyint', default: 1 }) status: number;
  @Column({ name: 'contact_name', length: 50, nullable: true }) contactName?: string;
  @Column({ name: 'contact_phone', length: 20, nullable: true }) contactPhone?: string;
  @Column({ name: 'contact_email', length: 100, nullable: true }) contactEmail?: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

```typescript
// src/modules/tenant/dto/tenant.dto.ts
export class CreateTenantDto {
  @IsString() @IsNotEmpty() tenantName: string;
  @IsString() @IsNotEmpty() tenantCode: string;
  @IsOptional() @IsString() contactName?: string;
  @IsOptional() @IsString() contactPhone?: string;
  @IsOptional() @IsString() contactEmail?: string;
}

export class UpdateTenantDto {
  @IsOptional() @IsString() tenantName?: string;
  @IsOptional() @IsString() contactName?: string;
  @IsOptional() @IsString() contactPhone?: string;
  @IsOptional() @IsString() contactEmail?: string;
  @IsOptional() @IsNumber() status?: number;
}
```

```typescript
// src/modules/tenant/tenant.service.ts
@Injectable()
export class TenantService {
  constructor(@InjectRepository(Tenant) private tenantRepo: Repository<Tenant>) {}

  async create(dto: CreateTenantDto): Promise<Tenant> {
    const exists = await this.tenantRepo.findOne({ where: { tenantCode: dto.tenantCode } });
    if (exists) throw new ConflictException('租户编码已存在');

    const tenant = this.tenantRepo.create({
      tenantId: snowflakeId.nextId(),
      status: 1,
      ...dto,
    });
    return this.tenantRepo.save(tenant);
  }

  async findAll(): Promise<Tenant[]> {
    return this.tenantRepo.find({ order: { createdAt: 'DESC' } });
  }
}
```

**Step 4: 接上控制器和模块**

```typescript
// src/modules/tenant/tenant.controller.ts
@UseGuards(JwtAuthGuard)
@Controller('tenants')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post() create(@Body() dto: CreateTenantDto) { return this.tenantService.create(dto); }
  @Get() findAll() { return this.tenantService.findAll(); }
  @Get(':tenantId') findOne(@Param('tenantId') tenantId: string) { return this.tenantService.findOne(tenantId); }
  @Put(':tenantId') update(@Param('tenantId') tenantId: string, @Body() dto: UpdateTenantDto) { return this.tenantService.update(tenantId, dto); }
  @Delete(':tenantId') remove(@Param('tenantId') tenantId: string) { return this.tenantService.remove(tenantId); }
}
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/tenant/tenant.service.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/modules/tenant src/app.module.ts
git commit -m "feat: add tenant management module"
```

---

### Task 4: 实现树路径工具

**Files:**
- Create: `src/common/utils/tree-path.util.ts`
- Create: `src/common/utils/tree-path.util.spec.ts`

**Step 1: 写失败测试**

```typescript
// src/common/utils/tree-path.util.spec.ts
import { TreePathUtil } from './tree-path.util';

describe('TreePathUtil', () => {
  it('builds root path', () => {
    expect(TreePathUtil.generatePath(null, 'c1')).toBe('/c1/');
  });

  it('builds child path', () => {
    expect(TreePathUtil.generatePath('/c1/', 'd1')).toBe('/c1/d1/');
  });

  it('calculates level', () => {
    expect(TreePathUtil.calculateLevel('/c1/d1/')).toBe(2);
  });

  it('prevents moving into descendant', () => {
    expect(TreePathUtil.isDescendantPath('/c1/d1/', '/c1/d1/d2/')).toBe(true);
  });
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/common/utils/tree-path.util.spec.ts`
Expected: FAIL with module not found

**Step 3: 写最小实现**

```typescript
// src/common/utils/tree-path.util.ts
export class TreePathUtil {
  static generatePath(parentPath: string | null, nodeId: string): string {
    return parentPath ? `${parentPath}${nodeId}/` : `/${nodeId}/`;
  }

  static calculateLevel(path: string): number {
    return path.split('/').filter(Boolean).length;
  }

  static replacePrefix(path: string, oldPrefix: string, newPrefix: string): string {
    return path.replace(oldPrefix, newPrefix);
  }

  static isDescendantPath(ancestorPath: string, targetPath: string): boolean {
    return targetPath.startsWith(ancestorPath);
  }
}
```

**Step 4: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/common/utils/tree-path.util.spec.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/common/utils/tree-path.util.ts src/common/utils/tree-path.util.spec.ts
git commit -m "feat: add tree path utility"
```

---

### Task 5: 实现公司管理模块

**Files:**
- Create: `src/modules/company/entities/company.entity.ts`
- Create: `src/modules/company/dto/company.dto.ts`
- Create: `src/modules/company/company.service.ts`
- Create: `src/modules/company/company.controller.ts`
- Create: `src/modules/company/company.module.ts`
- Create: `src/modules/company/company.service.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/company/company.service.spec.ts
it('creates company with computed path', async () => {
  const repo = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((payload) => payload),
    save: jest.fn(async (payload) => payload),
  };

  const service = new CompanyService(repo as any);
  const result = await service.create({ companyName: '总部' }, 't_1001');
  expect(result.companyId).toBeDefined();
  expect(result.path).toMatch(/^\/.+\/$/);
  expect(result.level).toBe(1);
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/company/company.service.spec.ts`
Expected: FAIL with module not found

**Step 3: 写最小实体与 DTO**

```typescript
// src/modules/company/entities/company.entity.ts
@Entity('company')
export class Company {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ name: 'tenant_id', length: 50 }) @Index() tenantId: string;
  @Column({ name: 'company_id', length: 50, unique: true }) @Index() companyId: string;
  @Column({ name: 'company_name', length: 100 }) companyName: string;
  @Column({ name: 'company_code', length: 50, nullable: true }) companyCode?: string;
  @Column({ name: 'parent_id', length: 50, nullable: true }) parentId?: string;
  @Column({ length: 500 }) path: string;
  @Column({ type: 'int', default: 1 }) level: number;
  @Column({ type: 'int', default: 0 }) sort: number;
  @Column({ name: 'leader_id', length: 50, nullable: true }) leaderId?: string;
  @Column({ type: 'tinyint', default: 1 }) status: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

```typescript
// src/modules/company/dto/company.dto.ts
export class CreateCompanyDto {
  @IsString() @IsNotEmpty() companyName: string;
  @IsOptional() @IsString() companyCode?: string;
  @IsOptional() @IsString() parentId?: string;
  @IsOptional() @IsString() leaderId?: string;
  @IsOptional() @IsNumber() sort?: number;
}

export class UpdateCompanyDto {
  @IsOptional() @IsString() companyName?: string;
  @IsOptional() @IsString() companyCode?: string;
  @IsOptional() @IsString() leaderId?: string;
  @IsOptional() @IsNumber() sort?: number;
  @IsOptional() @IsNumber() status?: number;
}

export class MoveCompanyDto {
  @IsOptional() @IsString() parentId?: string;
}
```

**Step 4: 写最小服务与控制器**

```typescript
// src/modules/company/company.service.ts
@Injectable()
export class CompanyService {
  constructor(@InjectRepository(Company) private companyRepo: Repository<Company>) {}

  async create(dto: CreateCompanyDto, tenantId: string): Promise<Company> {
    const companyId = snowflakeId.nextId();
    let parentPath: string | null = null;

    if (dto.parentId) {
      const parent = await this.findOne(dto.parentId, tenantId);
      parentPath = parent.path;
    }

    const path = TreePathUtil.generatePath(parentPath, companyId);
    const company = this.companyRepo.create({
      tenantId,
      companyId,
      companyName: dto.companyName,
      companyCode: dto.companyCode,
      parentId: dto.parentId,
      leaderId: dto.leaderId,
      sort: dto.sort ?? 0,
      path,
      level: TreePathUtil.calculateLevel(path),
      status: 1,
    });
    return this.companyRepo.save(company);
  }
}
```

```typescript
// src/modules/company/company.controller.ts
@UseGuards(JwtAuthGuard)
@Controller('companies')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post() create(@Body() dto: CreateCompanyDto, @TenantId() tenantId: string) {
    return this.companyService.create(dto, tenantId);
  }

  @Get() findAll(@TenantId() tenantId: string) {
    return this.companyService.findAll(tenantId);
  }

  @Get('tree/all') getTree(@TenantId() tenantId: string) {
    return this.companyService.getTree(tenantId);
  }
}
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/company/company.service.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/modules/company src/app.module.ts
git commit -m "feat: add company management module"
```

---

### Task 6: 实现部门管理模块

**Files:**
- Create: `src/modules/department/entities/department.entity.ts`
- Create: `src/modules/department/dto/department.dto.ts`
- Create: `src/modules/department/department.service.ts`
- Create: `src/modules/department/department.controller.ts`
- Create: `src/modules/department/department.module.ts`
- Create: `src/modules/department/department.service.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/department/department.service.spec.ts
it('creates department under company', async () => {
  const repo = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((payload) => payload),
    save: jest.fn(async (payload) => payload),
  };
  const companyRepo = {
    findOne: jest.fn().mockResolvedValue({ companyId: 'c_1', path: '/c_1/' }),
  };

  const service = new DepartmentService(repo as any, companyRepo as any);
  const result = await service.create({ companyId: 'c_1', departmentName: '技术部' }, 't_1001');
  expect(result.departmentId).toBeDefined();
  expect(result.path.startsWith('/')).toBe(true);
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/department/department.service.spec.ts`
Expected: FAIL

**Step 3: 写最小实体与 DTO**

```typescript
// src/modules/department/entities/department.entity.ts
@Entity('department')
export class Department {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ name: 'tenant_id', length: 50 }) @Index() tenantId: string;
  @Column({ name: 'company_id', length: 50 }) @Index() companyId: string;
  @Column({ name: 'department_id', length: 50, unique: true }) @Index() departmentId: string;
  @Column({ name: 'department_name', length: 100 }) departmentName: string;
  @Column({ name: 'department_code', length: 50, nullable: true }) departmentCode?: string;
  @Column({ name: 'parent_id', length: 50, nullable: true }) parentId?: string;
  @Column({ length: 500 }) path: string;
  @Column({ type: 'int', default: 1 }) level: number;
  @Column({ type: 'int', default: 0 }) sort: number;
  @Column({ name: 'leader_id', length: 50, nullable: true }) leaderId?: string;
  @Column({ type: 'tinyint', default: 1 }) status: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

**Step 4: 写最小服务与控制器**

```typescript
// src/modules/department/department.service.ts
@Injectable()
export class DepartmentService {
  constructor(
    @InjectRepository(Department) private departmentRepo: Repository<Department>,
    @InjectRepository(Company) private companyRepo: Repository<Company>,
  ) {}

  async create(dto: CreateDepartmentDto, tenantId: string): Promise<Department> {
    const departmentId = snowflakeId.nextId();
    const parent = dto.parentId ? await this.findOne(dto.parentId, tenantId) : null;
    const basePath = parent?.path ?? '/';
    const path = TreePathUtil.generatePath(basePath === '/' ? null : basePath, departmentId);

    const entity = this.departmentRepo.create({
      tenantId,
      companyId: dto.companyId,
      departmentId,
      departmentName: dto.departmentName,
      departmentCode: dto.departmentCode,
      parentId: dto.parentId,
      leaderId: dto.leaderId,
      sort: dto.sort ?? 0,
      path,
      level: TreePathUtil.calculateLevel(path),
      status: 1,
    });

    return this.departmentRepo.save(entity);
  }
}
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/department/department.service.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/modules/department src/app.module.ts
git commit -m "feat: add department management module"
```

---

### Task 7: 实现职务管理模块

**Files:**
- Create: `src/modules/position/entities/position.entity.ts`
- Create: `src/modules/position/dto/position.dto.ts`
- Create: `src/modules/position/position.service.ts`
- Create: `src/modules/position/position.controller.ts`
- Create: `src/modules/position/position.module.ts`
- Create: `src/modules/position/position.service.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/position/position.service.spec.ts
it('creates position inside tenant scope', async () => {
  const repo = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((payload) => payload),
    save: jest.fn(async (payload) => payload),
  };
  const service = new PositionService(repo as any);
  const result = await service.create({ positionName: '总监' }, 't_1001');
  expect(result.positionId).toBeDefined();
  expect(result.tenantId).toBe('t_1001');
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/position/position.service.spec.ts`
Expected: FAIL

**Step 3: 写最小实现**

```typescript
// src/modules/position/position.service.ts
@Injectable()
export class PositionService {
  constructor(@InjectRepository(Position) private positionRepo: Repository<Position>) {}

  async create(dto: CreatePositionDto, tenantId: string): Promise<Position> {
    const entity = this.positionRepo.create({
      tenantId,
      positionId: snowflakeId.nextId(),
      positionName: dto.positionName,
      positionCode: dto.positionCode,
      level: dto.level,
      sort: dto.sort ?? 0,
      remark: dto.remark,
      status: 1,
    });
    return this.positionRepo.save(entity);
  }
}
```

**Step 4: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/position/position.service.spec.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/modules/position src/app.module.ts
git commit -m "feat: add position management module"
```

---

### Task 8: 实现岗位管理模块

**Files:**
- Create: `src/modules/post/entities/post.entity.ts`
- Create: `src/modules/post/dto/post.dto.ts`
- Create: `src/modules/post/post.service.ts`
- Create: `src/modules/post/post.controller.ts`
- Create: `src/modules/post/post.module.ts`
- Create: `src/modules/post/post.service.spec.ts`
- Modify: `src/app.module.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/post/post.service.spec.ts
it('creates post with tenant and company scope', async () => {
  const repo = {
    create: jest.fn((payload) => payload),
    save: jest.fn(async (payload) => payload),
    findOne: jest.fn().mockResolvedValue(null),
  };
  const service = new PostService(repo as any);
  const result = await service.create({ companyId: 'c_1', postName: '后端工程师' }, 't_1001');
  expect(result.companyId).toBe('c_1');
  expect(result.postId).toBeDefined();
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/post/post.service.spec.ts`
Expected: FAIL

**Step 3: 写最小实现**

```typescript
// src/modules/post/post.service.ts
@Injectable()
export class PostService {
  constructor(@InjectRepository(Post) private postRepo: Repository<Post>) {}

  async create(dto: CreatePostDto, tenantId: string): Promise<Post> {
    const entity = this.postRepo.create({
      tenantId,
      companyId: dto.companyId,
      postId: snowflakeId.nextId(),
      postName: dto.postName,
      postCode: dto.postCode,
      positionId: dto.positionId,
      departmentId: dto.departmentId,
      sort: dto.sort ?? 0,
      remark: dto.remark,
      status: 1,
    });
    return this.postRepo.save(entity);
  }
}
```

**Step 4: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/post/post.service.spec.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/modules/post src/app.module.ts
git commit -m "feat: add post management module"
```

---

### Task 9: 扩展用户模块支持多部门与多岗位

**Files:**
- Create: `src/modules/user/entities/user-department.entity.ts`
- Create: `src/modules/user/entities/user-post.entity.ts`
- Create: `src/modules/user/dto/assign-departments.dto.ts`
- Create: `src/modules/user/dto/assign-posts.dto.ts`
- Modify: `src/modules/user/dto/index.ts`
- Modify: `src/modules/user/user.module.ts`
- Modify: `src/modules/user/user.service.ts`
- Modify: `src/modules/user/user.controller.ts`
- Create: `src/modules/user/user.organization.spec.ts`

**Step 1: 写失败测试**

```typescript
// src/modules/user/user.organization.spec.ts
it('assigns departments and updates primary company/department', async () => {
  const userRepo = {
    findOne: jest.fn().mockResolvedValue({ userId: 'u_1', companyId: 'c_old', departmentId: 'd_old' }),
    update: jest.fn(),
  };
  const userDepartmentRepo = {
    delete: jest.fn(),
    save: jest.fn(async (items) => items),
    find: jest.fn(async () => []),
  };
  const departmentRepo = {
    findOne: jest.fn().mockResolvedValue({ departmentId: 'd_1', companyId: 'c_1' }),
  };

  const service = new UserService(
    userRepo as any,
    {} as any,
    {} as any,
    {} as any,
    userDepartmentRepo as any,
    {} as any,
    departmentRepo as any,
  );

  await service.assignDepartments(
    'u_1',
    { departmentIds: ['d_1'], primaryDepartmentId: 'd_1' },
    't_1001',
    'admin_1',
  );

  expect(userDepartmentRepo.save).toHaveBeenCalled();
  expect(userRepo.update).toHaveBeenCalledWith({ userId: 'u_1' }, expect.objectContaining({
    companyId: 'c_1',
    departmentId: 'd_1',
  }));
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/user/user.organization.spec.ts`
Expected: FAIL because new entities/constructor params/methods do not exist

**Step 3: 建实体和 DTO**

```typescript
// src/modules/user/entities/user-department.entity.ts
@Entity('user_department')
export class UserDepartment {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ name: 'tenant_id', length: 50 }) @Index() tenantId: string;
  @Column({ name: 'user_id', length: 50 }) @Index() userId: string;
  @Column({ name: 'department_id', length: 50 }) @Index() departmentId: string;
  @Column({ name: 'is_primary', type: 'tinyint', default: 0 }) isPrimary: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

```typescript
// src/modules/user/dto/assign-departments.dto.ts
export class AssignDepartmentsDto {
  @IsArray() @ArrayNotEmpty() @IsString({ each: true }) departmentIds: string[];
  @IsString() @IsNotEmpty() primaryDepartmentId: string;
}

// src/modules/user/dto/assign-posts.dto.ts
class AssignPostItemDto {
  @IsString() @IsNotEmpty() postId: string;
  @IsString() @IsNotEmpty() departmentId: string;
}

export class AssignPostsDto {
  @ValidateNested({ each: true })
  @Type(() => AssignPostItemDto)
  posts: AssignPostItemDto[];
}
```

**Step 4: 在 `UserService`/`UserController` 追加最小功能**

```typescript
// src/modules/user/user.service.ts
async assignDepartments(
  userId: string,
  dto: AssignDepartmentsDto,
  tenantId: string,
  operatorId: string,
): Promise<void> {
  const primaryDepartment = await this.departmentRepository.findOne({
    where: { tenantId, departmentId: dto.primaryDepartmentId, status: 1 },
  });
  if (!primaryDepartment) throw new NotFoundException('主部门不存在');

  await this.userDepartmentRepository.delete({ userId });
  await this.userDepartmentRepository.save(
    dto.departmentIds.map((departmentId) => ({
      tenantId,
      userId,
      departmentId,
      isPrimary: departmentId === dto.primaryDepartmentId ? 1 : 0,
    })),
  );

  await this.userRepository.update(
    { userId },
    {
      companyId: primaryDepartment.companyId,
      departmentId: dto.primaryDepartmentId,
      updatedBy: operatorId,
    },
  );
}
```

```typescript
// src/modules/user/user.controller.ts
@Post(':userId/departments')
async assignDepartments(
  @Param('userId') userId: string,
  @Body() dto: AssignDepartmentsDto,
  @CurrentUser() user: JwtPayloadUser,
): Promise<{ message: string }> {
  await this.userService.assignDepartments(userId, dto, user.tenantId, user.sub);
  return { message: '部门分配成功' };
}

@Get(':userId/departments')
async getDepartments(
  @Param('userId') userId: string,
  @CurrentUser() user: JwtPayloadUser,
) {
  return this.userService.getDepartments(userId, user.tenantId);
}
```

**Step 5: 重新运行测试**

Run: `pnpm test -- --runTestsByPath src/modules/user/user.organization.spec.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/modules/user/entities/user-department.entity.ts src/modules/user/entities/user-post.entity.ts src/modules/user/dto/assign-departments.dto.ts src/modules/user/dto/assign-posts.dto.ts src/modules/user/dto/index.ts src/modules/user/user.module.ts src/modules/user/user.service.ts src/modules/user/user.controller.ts src/modules/user/user.organization.spec.ts
git commit -m "feat: add user organization assignment support"
```

---

### Task 10: 汇总接线、补充树移动与最终验证

**Files:**
- Modify: `src/modules/company/company.service.ts`
- Modify: `src/modules/company/company.controller.ts`
- Modify: `src/modules/department/department.service.ts`
- Modify: `src/modules/department/department.controller.ts`
- Modify: `src/app.module.ts`
- Modify: `test/app.e2e-spec.ts` (only if it breaks because of route assumptions)

**Step 1: 为公司/部门补移动能力的失败测试**

```typescript
// company.service.spec.ts / department.service.spec.ts
it('moves node and rewrites descendant paths', async () => {
  // mock current node, new parent, and descendants
  // expect repo.update to be called for node and each descendant
});
```

**Step 2: 运行测试确认失败**

Run: `pnpm test -- --runTestsByPath src/modules/company/company.service.spec.ts src/modules/department/department.service.spec.ts`
Expected: FAIL around missing move methods / missing descendant updates

**Step 3: 写最小移动实现**

```typescript
// pattern used in both company.service.ts and department.service.ts
async move(nodeId: string, dto: MoveCompanyDto, tenantId: string): Promise<void> {
  const node = await this.findOne(nodeId, tenantId);
  const oldPath = node.path;
  const newParent = dto.parentId ? await this.findOne(dto.parentId, tenantId) : null;
  const newPath = TreePathUtil.generatePath(newParent?.path ?? null, nodeId);

  if (newParent && TreePathUtil.isDescendantPath(oldPath, newParent.path)) {
    throw new BadRequestException('不能移动到自己的子节点下');
  }

  await this.companyRepo.update({ companyId: nodeId, tenantId }, {
    parentId: dto.parentId,
    path: newPath,
    level: TreePathUtil.calculateLevel(newPath),
  });

  const descendants = await this.companyRepo
    .createQueryBuilder('company')
    .where('company.tenantId = :tenantId', { tenantId })
    .andWhere('company.path LIKE :path', { path: `${oldPath}%` })
    .andWhere('company.companyId != :companyId', { companyId: nodeId })
    .getMany();

  for (const item of descendants) {
    const replaced = TreePathUtil.replacePrefix(item.path, oldPath, newPath);
    await this.companyRepo.update({ companyId: item.companyId, tenantId }, {
      path: replaced,
      level: TreePathUtil.calculateLevel(replaced),
    });
  }
}
```

**Step 4: 跑聚焦测试、构建、lint**

Run: `pnpm test -- --runTestsByPath src/common/context/tenant.context.spec.ts src/common/interceptors/tenant.interceptor.spec.ts src/common/subscribers/tenant.subscriber.spec.ts src/common/utils/tree-path.util.spec.ts src/modules/tenant/tenant.service.spec.ts src/modules/company/company.service.spec.ts src/modules/department/department.service.spec.ts src/modules/position/position.service.spec.ts src/modules/post/post.service.spec.ts src/modules/user/user.organization.spec.ts`
Expected: PASS

Run: `pnpm build`
Expected: PASS

Run: `pnpm lint`
Expected: PASS or only unrelated existing warnings

**Step 5: Commit**

```bash
git add src/modules/company/company.service.ts src/modules/company/company.controller.ts src/modules/department/department.service.ts src/modules/department/department.controller.ts src/app.module.ts test/app.e2e-spec.ts
git commit -m "feat: finish tenant organization integration"
```

---

## 交付后自检清单

- `tenants` CRUD 可用。
- `companies` 可创建、列表、树查询、移动、软删除。
- `departments` 可创建、列表、树查询、移动、软删除。
- `positions` / `posts` CRUD 可用。
- `users/:userId/departments` 与 `users/:userId/posts` 可分配和查询。
- 新增查询全部显式按 `tenantId` 过滤。
- 写入时 `tenantId` 不再靠调用方手写兜底。
- `User.companyId` / `User.departmentId` 始终表示主公司 / 主部门。
- 聚焦单测、`pnpm build`、`pnpm lint` 全部通过。

## 不要做的事

- 不要改现有 `auth` 登录流程。
- 不要引入 migration、CQRS、事件总线、缓存层等额外架构。
- 不要把组织架构关系拆成更多模块，优先把用户关联逻辑留在 `user` 模块中。
- 不要为了“通用性”重写现有 `menu`/`user` 的编码风格。

---

Plan complete. Execute in a dedicated worktree.
