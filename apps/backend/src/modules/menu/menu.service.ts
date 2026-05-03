import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Menu } from './entities/menu.entity';
import { CreateMenuDto, UpdateMenuDto, MenuTreeDto } from './dto/menu.dto';
import { snowflakeId } from '../../common/utils/snowflake.util';
import { PermissionService } from '../permission/permission.service';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Menu)
    private menuRepo: Repository<Menu>,
    private permissionService: PermissionService,
  ) {}

  /**
   * 创建菜单
   */
  async create(dto: CreateMenuDto, tenantId: string): Promise<Menu> {
    const menu = this.menuRepo.create({
      menuId: snowflakeId.nextId(),
      tenantId,
      ...dto,
      status: 1,
    });

    return this.menuRepo.save(menu);
  }

  /**
   * 更新菜单
   */
  async update(menuId: string, dto: UpdateMenuDto): Promise<Menu | null> {
    await this.menuRepo.update({ menuId }, dto);
    return this.findById(menuId);
  }

  /**
   * 删除菜单
   */
  async delete(menuId: string): Promise<void> {
    // 检查是否有子菜单
    const children = await this.menuRepo.find({
      where: { parentId: menuId },
    });

    if (children.length > 0) {
      throw new BadRequestException('该菜单下存在子菜单,无法删除');
    }

    await this.menuRepo.update({ menuId }, { status: 0 });
  }

  /**
   * 根据ID查询菜单
   */
  async findById(menuId: string): Promise<Menu | null> {
    return this.menuRepo.findOne({
      where: { menuId },
    });
  }

  /**
   * 查询所有菜单
   */
  async findAll(tenantId: string): Promise<Menu[]> {
    return this.menuRepo.find({
      where: { tenantId, status: 1 },
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * 构建菜单树
   */
  async buildMenuTree(tenantId: string, parentId?: string): Promise<MenuTreeDto[]> {
    const menus = await this.findAll(tenantId);
    return this.buildTree(menus, parentId);
  }

  /**
   * 根据用户权限获取菜单树
   */
  async getUserMenuTree(userId: string, tenantId: string): Promise<MenuTreeDto[]> {
    const menus = await this.menuRepo.find({
      where: {
        tenantId,
        status: 1,
        isVisible: 1,
      },
      order: { sortOrder: 'ASC' },
    });
    const permissions = await this.permissionService.getUserPermissions(userId);
    const allowedPermissionCodes = new Set(
      permissions.map((permission) => permission.permissionCode),
    );
    const accessibleMenuIds = new Set<string>();

    for (const menu of menus) {
      if (
        !menu.permissionCode ||
        allowedPermissionCodes.has(menu.permissionCode)
      ) {
        let currentMenuId: null | string = menu.menuId;

        while (currentMenuId) {
          accessibleMenuIds.add(currentMenuId);
          currentMenuId =
            menus.find((item) => item.menuId === currentMenuId)?.parentId ?? null;
        }
      }
    }

    return this.buildTree(
      menus.filter((menu) => accessibleMenuIds.has(menu.menuId)),
    );
  }

  /**
   * 递归构建树形结构
   */
  private buildTree(menus: Menu[], parentId?: string): MenuTreeDto[] {
    const tree: MenuTreeDto[] = [];
    const normalizedParentId = parentId ?? null;

    const children = menus.filter(
      (menu) => (menu.parentId ?? null) === normalizedParentId,
    );

    for (const menu of children) {
      const node: MenuTreeDto = {
        menuId: menu.menuId,
        menuName: menu.menuName,
        menuCode: menu.menuCode,
        menuType: menu.menuType,
        menuPath: menu.menuPath,
        componentPath: menu.componentPath,
        icon: menu.icon,
        sortOrder: menu.sortOrder,
        isExternal: menu.isExternal,
        isCache: menu.isCache,
        isVisible: menu.isVisible,
        permissionCode: menu.permissionCode,
        children: this.buildTree(menus, menu.menuId),
      };

      tree.push(node);
    }

    return tree;
  }

  /**
   * 获取菜单路径
   */
  async getMenuPath(menuId: string): Promise<string[]> {
    const path: string[] = [];
    let currentMenu = await this.findById(menuId);

    while (currentMenu) {
      path.unshift(currentMenu.menuName);
      if (currentMenu.parentId) {
        currentMenu = await this.findById(currentMenu.parentId);
      } else {
        break;
      }
    }

    return path;
  }

  /**
   * 验证菜单编码是否唯一
   */
  async isMenuCodeUnique(menuCode: string, tenantId: string, excludeMenuId?: string): Promise<boolean> {
    const query = this.menuRepo
      .createQueryBuilder('menu')
      .where('menu.menuCode = :menuCode', { menuCode })
      .andWhere('menu.tenantId = :tenantId', { tenantId });

    if (excludeMenuId) {
      query.andWhere('menu.menuId != :excludeMenuId', { excludeMenuId });
    }

    const count = await query.getCount();
    return count === 0;
  }
}
