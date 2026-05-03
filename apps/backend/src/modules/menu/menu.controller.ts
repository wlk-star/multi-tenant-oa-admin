import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateMenuDto, UpdateMenuDto } from './dto/menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../permission/guards/permission.guard';
import { RequirePermissions } from '../permission/decorators/permission.decorator';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { TenantId } from '../../common/decorators/user.decorator';

@Controller('menu')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  /**
   * 创建菜单
   */
  @Post()
  @RequirePermissions('system:menu:create')
  async create(
    @Body() createMenuDto: CreateMenuDto,
    @TenantId() tenantId: string,
  ) {
    return this.menuService.create(createMenuDto, tenantId);
  }

  /**
   * 更新菜单
   */
  @Put(':menuId')
  @RequirePermissions('system:menu:update')
  async update(
    @Param('menuId') menuId: string,
    @Body() updateMenuDto: UpdateMenuDto,
  ) {
    return this.menuService.update(menuId, updateMenuDto);
  }

  /**
   * 删除菜单
   */
  @Delete(':menuId')
  @RequirePermissions('system:menu:delete')
  async delete(@Param('menuId') menuId: string) {
    await this.menuService.delete(menuId);
    return { message: '删除成功' };
  }

  /**
   * 获取菜单详情
   */
  @Get(':menuId')
  @RequirePermissions('system:menu:view')
  async findOne(@Param('menuId') menuId: string) {
    return this.menuService.findById(menuId);
  }

  /**
   * 获取所有菜单列表
   */
  @Get()
  @RequirePermissions('system:menu:list')
  async findAll(@TenantId() tenantId: string) {
    return this.menuService.findAll(tenantId);
  }

  /**
   * 获取菜单树
   */
  @Get('tree/all')
  @RequirePermissions('system:menu:tree')
  async getMenuTree(@TenantId() tenantId: string) {
    return this.menuService.buildMenuTree(tenantId);
  }

  /**
   * 获取当前用户的菜单树
   */
  @Get('tree/my')
  async getMyMenuTree(
    @CurrentUser() user: any,
    @TenantId() tenantId: string,
  ) {
    return this.menuService.getUserMenuTree(user.userId, tenantId);
  }

  /**
   * 获取菜单路径
   */
  @Get(':menuId/path')
  async getMenuPath(@Param('menuId') menuId: string) {
    return this.menuService.getMenuPath(menuId);
  }
}
