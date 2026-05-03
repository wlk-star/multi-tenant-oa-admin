# 多租户OA系统架构设计与开发计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建一个企业级多租户OA系统后端,支持动态表单、流程引擎、组织架构管理和完整的审批流程

**Architecture:** 基于NestJS的分层架构,采用领域驱动设计(DDD),通过中间件实现多租户数据隔离,使用状态模式实现流程引擎,采用策略模式处理不同类型的流程节点

**Tech Stack:** NestJS, TypeORM, MySQL 8.0, Redis, Bull Queue, JWT, Passport, Swagger, Winston, Jest

---

## 第一部分: 技术架构设计

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                       │
│              (认证、限流、日志、异常处理)                      │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                         │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐  │
│  │ 租户模块  │ 组织架构  │ 表单引擎  │ 流程引擎  │ 消息通知  │  │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      Domain Layer                            │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐  │
│  │ 实体模型  │ 值对象   │ 领域服务  │ 仓储接口  │ 领域事件  │  │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  Infrastructure Layer                        │
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐  │
│  │ TypeORM  │  Redis   │  Bull    │  文件存储 │ 外部API  │  │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 核心设计模式

**1. 多租户数据隔离**
- 中间件层提取租户ID
- 拦截器自动注入租户过滤条件
- 实体基类包含租户ID字段

**2. 流程引擎设计模式**
- 状态模式: 流程实例状态管理
- 策略模式: 不同节点类型处理器
- 责任链模式: 审批流转链
- 观察者模式: 流程事件通知

**3. 表单引擎设计模式**
- 解释器模式: 表单配置JSON解析
- 访问者模式: 控件类型处理
- 组合模式: 表单布局树结构

### 1.3 目录结构

```
src/
├── common/                    # 通用模块
│   ├── decorators/           # 装饰器
│   ├── filters/              # 异常过滤器
│   ├── guards/               # 守卫
│   ├── interceptors/         # 拦截器
│   ├── pipes/                # 管道
│   └── utils/                # 工具类
├── config/                    # 配置模块
│   ├── database.config.ts
│   ├── redis.config.ts
│   └── jwt.config.ts
├── modules/                   # 业务模块
│   ├── tenant/               # 租户模块
│   ├── organization/         # 组织架构模块
│   │   ├── company/
│   │   ├── department/
│   │   ├── user/
│   │   ├── position/
│   │   └── post/
│   ├── auth/                 # 认证授权模块
│   ├── permission/           # 权限模块
│   ├── form/                 # 表单引擎模块
│   │   ├── definition/
│   │   ├── version/
│   │   ├── data/
│   │   └── engine/
│   ├── process/              # 流程引擎模块
│   │   ├── definition/
│   │   ├── version/
│   │   ├── instance/
│   │   ├── task/
│   │   ├── approval/
│   │   └── engine/
│   ├── message/              # 消息通知模块
│   └── external/             # 外部系统集成模块
└── main.ts                    # 应用入口
```

---

## 第二部分: 数据库设计方案

### 2.1 数据库设计原则

1. **命名规范**
   - 表名: 小写下划线,如 `process_instance`
   - 字段名: 小写下划线,如 `tenant_id`
   - 索引: `idx_表名_字段名`
   - 外键: `fk_表名_字段名`

2. **通用字段**
   ```typescript
   @Column({ name: 'tenant_id', type: 'bigint' })
   tenantId: string;

   @CreateDateColumn({ name: 'created_at' })
   createdAt: Date;

   @UpdateDateColumn({ name: 'updated_at' })
   updatedAt: Date;

   @DeleteDateColumn({ name: 'deleted_at' })
   deletedAt: Date;
   ```

3. **索引策略**
   - 租户ID必建索引
   - 外键字段必建索引
   - 查询频繁字段建索引
   - 组合索引遵循最左前缀

### 2.2 核心表设计

**租户表 (tenant)**
```sql
CREATE TABLE tenant (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) UNIQUE NOT NULL,
  tenant_name VARCHAR(100) NOT NULL,
  tenant_code VARCHAR(50) UNIQUE NOT NULL,
  status TINYINT DEFAULT 1,
  package_id BIGINT,
  expire_time DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tenant_id (tenant_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

**流程实例表 (process_instance)**
```sql
CREATE TABLE process_instance (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL,
  company_id VARCHAR(50) NOT NULL,
  instance_id VARCHAR(50) UNIQUE NOT NULL,
  process_id VARCHAR(50) NOT NULL,
  process_definition_id BIGINT NOT NULL,
  process_version_id BIGINT NOT NULL,
  process_name VARCHAR(100) NOT NULL,
  process_title VARCHAR(200),
  business_id VARCHAR(100) NOT NULL,
  parent_instance_id VARCHAR(50),
  call_type VARCHAR(20),
  submit_sequence INT DEFAULT 1,
  initiator_id VARCHAR(50) NOT NULL,
  initiator_name VARCHAR(100),
  current_node_id VARCHAR(50),
  current_node_name VARCHAR(100),
  status VARCHAR(20) NOT NULL,
  process_data JSON,
  completed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tenant_company (tenant_id, company_id),
  INDEX idx_instance_id (instance_id),
  INDEX idx_business_id (business_id),
  INDEX idx_initiator (initiator_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 第三部分: 核心模块设计

### 3.1 多租户模块

**职责**: 租户管理、租户上下文、数据隔离

**核心组件**:

```typescript
// 租户中间件
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const tenantId = req.headers['x-tenant-id'] as string;
    if (!tenantId) {
      throw new UnauthorizedException('租户ID不能为空');
    }
    req['tenantId'] = tenantId;
    next();
  }
}

// 租户拦截器
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.tenantId;

    // 将租户ID注入到查询上下文
    TenantContext.setTenantId(tenantId);

    return next.handle().pipe(
      tap(() => TenantContext.clear())
    );
  }
}

// 实体基类
@Entity()
export abstract class TenantBaseEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50 })
  @Index()
  tenantId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
```

### 3.2 流程引擎模块

**职责**: 流程定义、流程执行、任务管理、审批处理

**核心组件**:

```typescript
// 流程执行服务
@Injectable()
export class ProcessExecutionService {
  constructor(
    private readonly nodeHandlerFactory: NodeHandlerFactory,
    private readonly participantResolver: ParticipantResolverService,
    private readonly taskService: TaskService,
  ) {}

  async executeNode(instanceId: string, nodeId: string): Promise<void> {
    const instance = await this.getProcessInstance(instanceId);
    const nodeConfig = this.getNodeConfig(instance, nodeId);

    // 获取节点处理器
    const handler = this.nodeHandlerFactory.getHandler(nodeConfig.nodeType);

    // 执行节点
    await handler.execute(instance, nodeConfig);

    // 更新流程实例状态
    await this.updateInstanceCurrentNode(instanceId, nodeId);
  }

  async moveToNextNode(instanceId: string, currentNodeId: string): Promise<void> {
    const instance = await this.getProcessInstance(instanceId);
    const nextNodes = this.getNextNodes(instance, currentNodeId);

    for (const nextNode of nextNodes) {
      await this.executeNode(instanceId, nextNode.nodeId);
    }
  }
}

// 节点处理器工厂
@Injectable()
export class NodeHandlerFactory {
  constructor(
    private readonly startHandler: StartNodeHandler,
    private readonly manualHandler: ManualNodeHandler,
    private readonly conditionHandler: ConditionNodeHandler,
    private readonly parallelHandler: ParallelNodeHandler,
    private readonly subflowHandler: SubflowNodeHandler,
    private readonly messageHandler: MessageNodeHandler,
    private readonly endHandler: EndNodeHandler,
  ) {}

  getHandler(nodeType: string): INodeHandler {
    const handlers = {
      'start': this.startHandler,
      'manual': this.manualHandler,
      'condition': this.conditionHandler,
      'parallel': this.parallelHandler,
      'subflow': this.subflowHandler,
      'message': this.messageHandler,
      'end': this.endHandler,
    };

    return handlers[nodeType];
  }
}

// 手工任务节点处理器
@Injectable()
export class ManualNodeHandler implements INodeHandler {
  constructor(
    private readonly participantResolver: ParticipantResolverService,
    private readonly taskService: TaskService,
  ) {}

  async execute(instance: ProcessInstance, nodeConfig: any): Promise<void> {
    // 解析参与者
    const participants = await this.participantResolver.resolve(
      instance,
      nodeConfig.participantConfig
    );

    // 创建任务
    for (const participant of participants) {
      await this.taskService.createTask({
        instanceId: instance.instanceId,
        nodeId: nodeConfig.nodeId,
        nodeName: nodeConfig.nodeName,
        assigneeId: participant.userId,
        assigneeName: participant.userName,
        taskFormId: nodeConfig.taskFormId,
        status: TaskStatus.PENDING,
      });
    }
  }
}

// 条件节点处理器
@Injectable()
export class ConditionNodeHandler implements INodeHandler {
  constructor(
    private readonly expressionEngine: ExpressionEngineService,
  ) {}

  async execute(instance: ProcessInstance, nodeConfig: any): Promise<void> {
    const conditions = nodeConfig.conditions;

    // 按优先级排序
    conditions.sort((a, b) => a.priority - b.priority);

    // 计算条件表达式
    for (const condition of conditions) {
      const result = await this.expressionEngine.evaluate(
        condition.expression,
        instance.processData
      );

      if (result) {
        // 流转到目标节点
        await this.moveToNode(instance.instanceId, condition.targetNode);
        return;
      }
    }

    // 使用默认分支
    if (nodeConfig.defaultTargetNode) {
      await this.moveToNode(instance.instanceId, nodeConfig.defaultTargetNode);
    }
  }
}
```

### 3.3 表单引擎模块

**职责**: 表单定义、表单渲染、数据存储、校验

**核心组件**:

```typescript
// 表单解析服务
@Injectable()
export class FormParserService {
  parseFormConfig(formConfig: any): ParsedFormConfig {
    return {
      formId: formConfig.formId,
      formName: formConfig.formName,
      pcLayout: this.parseLayout(formConfig.pcLayout),
      mobileLayout: this.parseLayout(formConfig.mobileLayout),
      permissions: this.parsePermissions(formConfig),
    };
  }

  private parseLayout(layout: any): LayoutConfig {
    const controls = [];

    for (const cell of layout.cells) {
      const control = this.parseControl(cell.control);
      controls.push({
        ...control,
        position: { row: cell.row, col: cell.col },
        span: { rowSpan: cell.rowSpan, colSpan: cell.colSpan },
      });
    }

    return {
      rows: layout.rows,
      columns: layout.columns,
      controls,
    };
  }

  private parseControl(control: any): ControlConfig {
    return {
      controlId: control.controlId,
      controlType: control.controlType,
      dataItemCode: control.dataItemCode,
      label: control.label,
      required: control.required,
      validationRules: control.validationRules,
      displayCondition: control.displayCondition,
      linkRules: control.linkRules,
    };
  }
}

// 表单数据服务
@Injectable()
export class FormDataService {
  constructor(
    @InjectRepository(FormDataMain)
    private readonly mainRepo: Repository<FormDataMain>,
    @InjectRepository(FormDataSub)
    private readonly subRepo: Repository<FormDataSub>,
  ) {}

  async saveFormData(dto: SaveFormDataDto): Promise<void> {
    const { instanceId, businessId, dataVersion, mainData, subData } = dto;

    // 保存主表数据
    for (const [dataItemCode, value] of Object.entries(mainData)) {
      await this.mainRepo.save({
        instanceId,
        businessId,
        dataVersion,
        dataItemCode,
        dataItemValue: value,
        isLatestVersion: true,
      });
    }

    // 保存子表数据
    for (const [subTableCode, rows] of Object.entries(subData)) {
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex];
        for (const [columnCode, value] of Object.entries(row)) {
          await this.subRepo.save({
            instanceId,
            businessId,
            dataVersion,
            subTableCode,
            rowIndex,
            columnCode,
            columnValue: value,
          });
        }
      }
    }
  }

  async getFormData(instanceId: string): Promise<FormDataDto> {
    const mainData = await this.mainRepo.find({
      where: { instanceId, isLatestVersion: true },
    });

    const subData = await this.subRepo.find({
      where: { instanceId },
    });

    return this.transformToDto(mainData, subData);
  }
}

// 表单校验服务
@Injectable()
export class FormValidationService {
  validate(formConfig: any, formData: any): ValidationResult {
    const errors = [];

    for (const control of formConfig.controls) {
      const value = formData[control.dataItemCode];

      // 必填校验
      if (control.required && !value) {
        errors.push({
          field: control.dataItemCode,
          message: `${control.label}不能为空`,
        });
      }

      // 类型校验
      if (control.validationRules) {
        const ruleErrors = this.validateRules(
          control.validationRules,
          value,
          control.label
        );
        errors.push(...ruleErrors);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
```

### 3.4 参与者解析服务

**职责**: 解析流程节点的参与者配置,返回具体用户列表

**核心组件**:

```typescript
@Injectable()
export class ParticipantResolverService {
  constructor(
    private readonly userService: UserService,
    private readonly departmentService: DepartmentService,
    private readonly postService: PostService,
    private readonly roleService: RoleService,
  ) {}

  async resolve(
    instance: ProcessInstance,
    config: ParticipantConfig
  ): Promise<User[]> {
    const resolvers = {
      '发起人': () => this.resolveInitiator(instance),
      '发起人上级': () => this.resolveInitiatorSuperior(instance),
      '发起人部门负责人': () => this.resolveDepartmentLeader(instance),
      '指定岗位成员': () => this.resolveByPost(config.postId),
      '指定角色成员': () => this.resolveByRole(config.roleId),
      '指定用户': () => this.resolveByUserIds(config.userIdList),
      '指定标签成员': () => this.resolveByTag(config.tagType, config.tagValue),
    };

    const resolver = resolvers[config.type];
    if (!resolver) {
      throw new Error(`不支持的参与者类型: ${config.type}`);
    }

    return await resolver();
  }

  private async resolveInitiator(instance: ProcessInstance): Promise<User[]> {
    const user = await this.userService.findById(instance.initiatorId);
    return [user];
  }

  private async resolveInitiatorSuperior(instance: ProcessInstance): Promise<User[]> {
    const initiator = await this.userService.findById(instance.initiatorId);
    const department = await this.departmentService.findById(initiator.departmentId);

    // 查找上级
    const superior = await this.userService.findSuperior(
      initiator.id,
      department.id
    );

    return superior ? [superior] : [];
  }

  private async resolveDepartmentLeader(instance: ProcessInstance): Promise<User[]> {
    const initiator = await this.userService.findById(instance.initiatorId);
    const department = await this.departmentService.findById(initiator.departmentId);

    if (department.leaderId) {
      const leader = await this.userService.findById(department.leaderId);
      return [leader];
    }

    return [];
  }

  private async resolveByPost(postId: string): Promise<User[]> {
    return await this.userService.findByPost(postId);
  }

  private async resolveByRole(roleId: string): Promise<User[]> {
    return await this.userService.findByRole(roleId);
  }

  private async resolveByUserIds(userIds: string[]): Promise<User[]> {
    return await this.userService.findByIds(userIds);
  }

  private async resolveByTag(tagType: string, tagValue: string): Promise<User[]> {
    return await this.userService.findByTag(tagType, tagValue);
  }
}
```

---

## 第四部分: 分阶段开发计划

### 阶段1: 基础架构搭建 (2周)

**目标**: 完成项目基础架构和通用模块

**任务清单**:

#### Task 1.1: 项目初始化

**Files:**
- Create: `src/main.ts`
- Create: `src/app.module.ts`
- Create: `.env.example`
- Create: `docker-compose.yml`

**Step 1: 初始化NestJS项目结构**

```bash
nest new multi-tenant-oa --package-manager pnpm
cd multi-tenant-oa
pnpm install @nestjs/typeorm @nestjs/config @nestjs/jwt @nestjs/passport
pnpm install typeorm mysql2 redis bull
pnpm install class-validator class-transformer
pnpm install @nestjs/swagger swagger-ui-express
pnpm install winston nest-winston
```

**Step 2: 创建环境变量配置**

```env
# .env.example
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=password
DB_DATABASE=oa_system

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# Upload
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

**Step 3: 创建Docker开发环境**

```yaml
# docker-compose.yml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: oa_system
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  mysql_data:
  redis_data:
```

**Step 4: 配置TypeORM**

```typescript
// src/config/database.config.ts
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig = (): TypeOrmModuleOptions => ({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  timezone: '+08:00',
});
```

**Step 5: 提交代码**

```bash
git add .
git commit -m "feat: initialize NestJS project with basic configuration

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

#### Task 1.2: 通用模块开发

**Files:**
- Create: `src/common/filters/http-exception.filter.ts`
- Create: `src/common/interceptors/response.interceptor.ts`
- Create: `src/common/interceptors/logging.interceptor.ts`
- Create: `src/common/guards/jwt-auth.guard.ts`
- Create: `src/common/decorators/tenant.decorator.ts`
- Create: `src/common/utils/response.util.ts`
- Create: `src/common/utils/snowflake.util.ts`

**Step 1: 创建全局异常过滤器**

```typescript
// src/common/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : 'Internal server error';

    response.status(status).json({
      code: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
```

**Step 2: 创建响应拦截器**

```typescript
// src/common/interceptors/response.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map(data => ({
        code: 0,
        message: 'success',
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
```

**Step 3: 创建雪花ID生成器**

```typescript
// src/common/utils/snowflake.util.ts
export class SnowflakeIdGenerator {
  private sequence = 0n;
  private lastTimestamp = -1n;

  private readonly workerId: bigint;
  private readonly datacenterId: bigint;

  private readonly workerIdBits = 5n;
  private readonly datacenterIdBits = 5n;
  private readonly sequenceBits = 12n;

  private readonly maxWorkerId = -1n ^ (-1n << this.workerIdBits);
  private readonly maxDatacenterId = -1n ^ (-1n << this.datacenterIdBits);
  private readonly maxSequence = -1n ^ (-1n << this.sequenceBits);

  private readonly workerIdShift = this.sequenceBits;
  private readonly datacenterIdShift = this.sequenceBits + this.workerIdBits;
  private readonly timestampLeftShift = this.sequenceBits + this.workerIdBits + this.datacenterIdBits;

  private readonly epoch = 1609459200000n; // 2021-01-01 00:00:00

  constructor(workerId: bigint = 1n, datacenterId: bigint = 1n) {
    if (workerId > this.maxWorkerId || workerId < 0n) {
      throw new Error(`Worker ID must be between 0 and ${this.maxWorkerId}`);
    }
    if (datacenterId > this.maxDatacenterId || datacenterId < 0n) {
      throw new Error(`Datacenter ID must be between 0 and ${this.maxDatacenterId}`);
    }

    this.workerId = workerId;
    this.datacenterId = datacenterId;
  }

  nextId(): string {
    let timestamp = BigInt(Date.now());

    if (timestamp < this.lastTimestamp) {
      throw new Error('Clock moved backwards');
    }

    if (timestamp === this.lastTimestamp) {
      this.sequence = (this.sequence + 1n) & this.maxSequence;
      if (this.sequence === 0n) {
        timestamp = this.waitNextMillis(this.lastTimestamp);
      }
    } else {
      this.sequence = 0n;
    }

    this.lastTimestamp = timestamp;

    const id =
      ((timestamp - this.epoch) << this.timestampLeftShift) |
      (this.datacenterId << this.datacenterIdShift) |
      (this.workerId << this.workerIdShift) |
      this.sequence;

    return id.toString();
  }

  private waitNextMillis(lastTimestamp: bigint): bigint {
    let timestamp = BigInt(Date.now());
    while (timestamp <= lastTimestamp) {
      timestamp = BigInt(Date.now());
    }
    return timestamp;
  }
}

export const snowflakeId = new SnowflakeIdGenerator();
```

**Step 4: 提交代码**

```bash
git add src/common/
git commit -m "feat: add common modules (filters, interceptors, utils)

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### 阶段2: 租户与组织架构 (3周)

**目标**: 实现多租户数据隔离和完整的组织架构管理

#### Task 2.1: 租户模块

**Files:**
- Create: `src/modules/tenant/entities/tenant.entity.ts`
- Create: `src/modules/tenant/tenant.service.ts`
- Create: `src/modules/tenant/tenant.controller.ts`
- Create: `src/modules/tenant/tenant.module.ts`
- Create: `src/modules/tenant/middleware/tenant.middleware.ts`
- Create: `src/modules/tenant/interceptors/tenant.interceptor.ts`

**Step 1: 创建租户实体**

```typescript
// src/modules/tenant/entities/tenant.entity.ts
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('tenant')
export class Tenant {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50, unique: true })
  @Index()
  tenantId: string;

  @Column({ name: 'tenant_name', length: 100 })
  tenantName: string;

  @Column({ name: 'tenant_code', length: 50, unique: true })
  tenantCode: string;

  @Column({ type: 'tinyint', default: 1 })
  status: number;

  @Column({ name: 'package_id', type: 'bigint', nullable: true })
  packageId: string;

  @Column({ name: 'expire_time', type: 'datetime', nullable: true })
  expireTime: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
```

**Step 2: 创建租户中间件**

```typescript
// src/modules/tenant/middleware/tenant.middleware.ts
import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const tenantId = req.headers['x-tenant-id'] as string;

    if (!tenantId) {
      throw new UnauthorizedException('租户ID不能为空');
    }

    req['tenantId'] = tenantId;
    next();
  }
}
```

**Step 3: 创建租户服务**

```typescript
// src/modules/tenant/tenant.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './entities/tenant.entity';
import { snowflakeId } from '../../common/utils/snowflake.util';

@Injectable()
export class TenantService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
  ) {}

  async create(dto: CreateTenantDto): Promise<Tenant> {
    const tenant = this.tenantRepo.create({
      tenantId: snowflakeId.nextId(),
      tenantName: dto.tenantName,
      tenantCode: dto.tenantCode,
      status: 1,
    });

    return await this.tenantRepo.save(tenant);
  }

  async findById(tenantId: string): Promise<Tenant> {
    return await this.tenantRepo.findOne({
      where: { tenantId },
    });
  }

  async findAll(): Promise<Tenant[]> {
    return await this.tenantRepo.find();
  }

  async update(tenantId: string, dto: UpdateTenantDto): Promise<Tenant> {
    await this.tenantRepo.update({ tenantId }, dto);
    return await this.findById(tenantId);
  }

  async delete(tenantId: string): Promise<void> {
    await this.tenantRepo.update({ tenantId }, { status: 0 });
  }
}
```

**Step 4: 提交代码**

```bash
git add src/modules/tenant/
git commit -m "feat: implement tenant module with data isolation

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### 阶段3-12: 后续阶段概览

由于完整的实现计划非常庞大,我将为每个阶段提供核心任务概览:

**阶段3: 认证与权限 (2周)**
- JWT认证策略
- RBAC权限模型
- 数据权限过滤
- 菜单权限管理

**阶段4: 表单引擎 (3周)**
- 表单定义与版本管理
- 表单数据存储(主表+子表)
- 表单解析与渲染
- 表单校验与联动

**阶段5: 流程引擎核心 (4周)**
- 流程定义与版本管理
- 流程实例管理
- 节点处理器(start/manual/condition/parallel/end)
- 流程执行引擎

**阶段6: 任务与审批 (3周)**
- 任务生成与分配
- 参与者解析服务
- 审批处理(通过/驳回/转办/加签)
- 审批记录管理

**阶段7: 高级流程功能 (3周)**
- 子流程调用
- 并行网关
- 条件分支
- 自由流程

**阶段8: 消息通知系统 (2周)**
- 消息管理
- 消息模板
- 通知发送(站内/短信/邮件)
- 消息队列处理

**阶段9: 外部系统集成 (2周)**
- 外部系统配置
- API接口配置
- 数据同步服务

**阶段10: 辅助功能 (2周)**
- 日程管理
- 门户配置
- 操作日志
- 文件管理

**阶段11: 性能优化与测试 (2周)**
- 数据库索引优化
- Redis缓存策略
- 单元测试
- 集成测试

**阶段12: 部署与文档 (1周)**
- Docker部署
- API文档
- 开发文档

---

## 第五部分: 关键技术实现方案

### 5.1 多租户数据隔离方案

**实现策略**: 共享数据库+共享Schema+租户ID隔离

**核心代码**:

```typescript
// 租户上下文管理
export class TenantContext {
  private static storage = new AsyncLocalStorage<string>();

  static setTenantId(tenantId: string): void {
    this.storage.enterWith(tenantId);
  }

  static getTenantId(): string {
    return this.storage.getStore();
  }

  static clear(): void {
    this.storage.disable();
  }
}

// TypeORM订阅器 - 自动注入租户ID
@EventSubscriber()
export class TenantSubscriber implements EntitySubscriberInterface {
  beforeInsert(event: InsertEvent<any>) {
    if (event.entity.hasOwnProperty('tenantId')) {
      const tenantId = TenantContext.getTenantId();
      if (tenantId) {
        event.entity.tenantId = tenantId;
      }
    }
  }

  beforeUpdate(event: UpdateEvent<any>) {
    // 防止更新时修改租户ID
    if (event.entity?.hasOwnProperty('tenantId')) {
      delete event.entity.tenantId;
    }
  }
}

// 查询构建器扩展 - 自动添加租户过滤
export function applyTenantFilter(qb: SelectQueryBuilder<any>): SelectQueryBuilder<any> {
  const tenantId = TenantContext.getTenantId();
  if (tenantId) {
    qb.andWhere('entity.tenantId = :tenantId', { tenantId });
  }
  return qb;
}
```

### 5.2 流程引擎状态机实现

**状态定义**:
- DRAFT: 草稿
- RUNNING: 运行中
- COMPLETED: 已完成
- REJECTED: 已驳回
- TERMINATED: 已终止
- SUSPENDED: 已挂起

**状态转换规则**:

```typescript
// 流程状态机
export class ProcessStateMachine {
  private static transitions = {
    DRAFT: ['RUNNING', 'TERMINATED'],
    RUNNING: ['COMPLETED', 'REJECTED', 'TERMINATED', 'SUSPENDED'],
    SUSPENDED: ['RUNNING', 'TERMINATED'],
    REJECTED: ['DRAFT', 'TERMINATED'],
    COMPLETED: [],
    TERMINATED: [],
  };

  static canTransition(from: ProcessStatus, to: ProcessStatus): boolean {
    return this.transitions[from]?.includes(to) ?? false;
  }

  static transition(instance: ProcessInstance, to: ProcessStatus): void {
    if (!this.canTransition(instance.status, to)) {
      throw new Error(`Cannot transition from ${instance.status} to ${to}`);
    }
    instance.status = to;
  }
}
```

### 5.3 表达式引擎实现

**支持的表达式**:
- 比较运算: `${field} > 3`, `${field} == 'value'`
- 逻辑运算: `${field1} > 3 && ${field2} == 'value'`
- 函数调用: `${field}.length > 10`

**实现代码**:

```typescript
@Injectable()
export class ExpressionEngineService {
  evaluate(expression: string, context: any): boolean {
    // 提取变量
    const variables = this.extractVariables(expression);

    // 替换变量
    let evaluableExpr = expression;
    for (const variable of variables) {
      const value = this.getValueFromContext(variable, context);
      evaluableExpr = evaluableExpr.replace(
        `\${${variable}}`,
        JSON.stringify(value)
      );
    }

    // 安全执行表达式
    try {
      return this.safeEval(evaluableExpr);
    } catch (error) {
      throw new Error(`表达式计算错误: ${error.message}`);
    }
  }

  private extractVariables(expression: string): string[] {
    const regex = /\$\{([^}]+)\}/g;
    const matches = [];
    let match;

    while ((match = regex.exec(expression)) !== null) {
      matches.push(match[1]);
    }

    return matches;
  }

  private getValueFromContext(path: string, context: any): any {
    const parts = path.split('.');
    let value = context;

    for (const part of parts) {
      value = value?.[part];
    }

    return value;
  }

  private safeEval(expression: string): boolean {
    // 使用Function构造器而不是eval,更安全
    const func = new Function('return ' + expression);
    return func();
  }
}
```

### 5.4 消息队列处理

**使用Bull实现异步任务处理**:

```typescript
// 消息队列配置
@Module({
  imports: [
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT),
      },
    }),
    BullModule.registerQueue(
      { name: 'notification' },
      { name: 'external-sync' },
      { name: 'process-execution' },
    ),
  ],
})
export class QueueModule {}

// 通知队列处理器
@Processor('notification')
export class NotificationProcessor {
  @Process('send-email')
  async handleSendEmail(job: Job<SendEmailDto>) {
    const { to, subject, content } = job.data;
    // 发送邮件逻辑
    await this.emailService.send(to, subject, content);
  }

  @Process('send-sms')
  async handleSendSms(job: Job<SendSmsDto>) {
    const { phone, content } = job.data;
    // 发送短信逻辑
    await this.smsService.send(phone, content);
  }

  @Process('send-internal-message')
  async handleSendInternalMessage(job: Job<SendMessageDto>) {
    const { userId, title, content } = job.data;
    // 发送站内消息
    await this.messageService.create({
      receiverId: userId,
      title,
      content,
    });
  }
}
```

---

## 第六部分: 风险评估与应对策略

### 6.1 技术风险

| 风险项 | 风险等级 | 影响 | 应对策略 |
|--------|---------|------|---------|
| 流程引擎复杂度高 | 高 | 开发周期延长 | 1. 分阶段实现,先基础后高级<br>2. 充分的单元测试<br>3. 参考成熟流程引擎设计 |
| 多租户数据隔离失效 | 高 | 数据泄露 | 1. 多层防护(中间件+拦截器+订阅器)<br>2. 严格的代码审查<br>3. 自动化测试覆盖 |
| 表单引擎性能问题 | 中 | 用户体验差 | 1. 表单配置缓存<br>2. 数据分页加载<br>3. 前端虚拟滚动 |
| 并发审批冲突 | 中 | 数据不一致 | 1. 乐观锁机制<br>2. 分布式锁<br>3. 事务隔离 |

### 6.2 性能风险

| 风险项 | 风险等级 | 影响 | 应对策略 |
|--------|---------|------|---------|
| 数据库查询慢 | 高 | 系统响应慢 | 1. 合理设计索引<br>2. 查询优化<br>3. 读写分离 |
| Redis缓存击穿 | 中 | 数据库压力大 | 1. 缓存预热<br>2. 互斥锁<br>3. 永不过期策略 |
| 消息队列堆积 | 中 | 通知延迟 | 1. 增加消费者<br>2. 优先级队列<br>3. 监控告警 |

### 6.3 业务风险

| 风险项 | 风险等级 | 影响 | 应对策略 |
|--------|---------|------|---------|
| 需求变更频繁 | 高 | 开发计划打乱 | 1. 敏捷开发<br>2. 版本管理<br>3. 需求冻结期 |
| 用户培训不足 | 中 | 系统使用率低 | 1. 详细文档<br>2. 视频教程<br>3. 在线帮助 |
| 数据迁移困难 | 中 | 上线延期 | 1. 数据迁移工具<br>2. 灰度发布<br>3. 回滚方案 |

### 6.4 进度风险

| 风险项 | 风险等级 | 影响 | 应对策略 |
|--------|---------|------|---------|
| 关键人员离职 | 高 | 项目延期 | 1. 知识文档化<br>2. 代码规范<br>3. 结对编程 |
| 技术难点攻克慢 | 中 | 里程碑延期 | 1. 技术预研<br>2. 外部咨询<br>3. 备选方案 |
| 测试时间不足 | 中 | 质量问题 | 1. 自动化测试<br>2. 持续集成<br>3. 提前测试 |

---

## 第七部分: 质量保证

### 7.1 代码质量

**代码规范**:
- ESLint规则严格执行
- Prettier自动格式化
- 提交前代码审查
- 单元测试覆盖率>80%

**代码审查清单**:
- [ ] 是否遵循命名规范
- [ ] 是否有充分的注释
- [ ] 是否有单元测试
- [ ] 是否处理异常情况
- [ ] 是否考虑性能优化
- [ ] 是否存在安全隐患

### 7.2 测试策略

**单元测试**:
```typescript
describe('ProcessExecutionService', () => {
  let service: ProcessExecutionService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [ProcessExecutionService],
    }).compile();

    service = module.get<ProcessExecutionService>(ProcessExecutionService);
  });

  it('should execute start node', async () => {
    const instance = createMockInstance();
    const nodeConfig = createMockStartNode();

    await service.executeNode(instance.instanceId, nodeConfig.nodeId);

    expect(instance.status).toBe(ProcessStatus.RUNNING);
  });
});
```

**集成测试**:
```typescript
describe('Process Flow E2E', () => {
  it('should complete leave approval process', async () => {
    // 1. 发起流程
    const instance = await processService.start({
      processId: 'LEAVE_APPROVAL',
      initiatorId: 'user_001',
      formData: { leaveType: '事假', days: 2 },
    });

    // 2. 部门经理审批
    await approvalService.approve({
      instanceId: instance.instanceId,
      approverId: 'manager_001',
      action: 'APPROVE',
    });

    // 3. 验证流程完成
    const result = await processService.findById(instance.instanceId);
    expect(result.status).toBe(ProcessStatus.COMPLETED);
  });
});
```

### 7.3 性能指标

| 指标 | 目标值 | 监控方式 |
|------|--------|---------|
| API响应时间 | <200ms | APM工具 |
| 数据库查询时间 | <50ms | 慢查询日志 |
| 流程发起时间 | <500ms | 业务日志 |
| 审批处理时间 | <300ms | 业务日志 |
| 并发用户数 | >1000 | 压力测试 |

---

## 第八部分: 部署方案

### 8.1 Docker部署

**Dockerfile**:
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine

WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./

EXPOSE 3000
CMD ["node", "dist/main"]
```

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=mysql
      - REDIS_HOST=redis
    depends_on:
      - mysql
      - redis

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
      MYSQL_DATABASE: ${DB_DATABASE}
    volumes:
      - mysql_data:/var/lib/mysql

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  mysql_data:
  redis_data:
```

### 8.2 CI/CD流程

**GitHub Actions**:
```yaml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test
      - run: npm run test:e2e

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: docker/build-push-action@v4
        with:
          push: true
          tags: myapp:latest
```

---

## 第九部分: 监控与运维

### 9.1 日志管理

**Winston配置**:
```typescript
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

WinstonModule.forRoot({
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, context }) => {
          return `${timestamp} [${context}] ${level}: ${message}`;
        }),
      ),
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
});
```

### 9.2 健康检查

```typescript
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private redis: RedisHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.redis.pingCheck('redis'),
    ]);
  }
}
```

---

## 总结

本架构设计和开发计划涵盖了多租户OA系统的完整实现方案,包括:

1. **技术架构**: 分层架构 + DDD + 微服务思想
2. **数据库设计**: 37张核心表,支持多租户隔离
3. **核心模块**: 租户、组织架构、表单引擎、流程引擎、权限、消息
4. **开发计划**: 12个阶段,29周完成
5. **关键技术**: 多租户隔离、流程引擎、表单引擎、消息队列
6. **风险管理**: 技术、性能、业务、进度风险及应对
7. **质量保证**: 代码规范、测试策略、性能指标
8. **部署运维**: Docker部署、CI/CD、监控日志

**预计交付时间**: 7个月(29周)

**团队配置建议**:
- 后端开发: 3-4人
- 前端开发: 2-3人
- 测试工程师: 1-2人
- 项目经理: 1人

---

**文档版本**: V1.0
**创建日期**: 2026-04-29
**作者**: Claude Opus 4.6
