import { IsString, IsNotEmpty, IsOptional, IsNumber, IsIn } from 'class-validator';

export class CreateMenuDto {
  @IsString()
  @IsNotEmpty({ message: '菜单名称不能为空' })
  menuName: string;

  @IsString()
  @IsNotEmpty({ message: '菜单编码不能为空' })
  menuCode: string;

  @IsString()
  @IsNotEmpty({ message: '菜单类型不能为空' })
  @IsIn(['DIRECTORY', 'MENU', 'BUTTON'], { message: '菜单类型必须是 DIRECTORY/MENU/BUTTON' })
  menuType: string;

  @IsString()
  @IsOptional()
  parentId?: string;

  @IsString()
  @IsOptional()
  menuPath?: string;

  @IsString()
  @IsOptional()
  componentPath?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsNumber()
  @IsOptional()
  sortOrder?: number;

  @IsNumber()
  @IsOptional()
  isExternal?: number;

  @IsNumber()
  @IsOptional()
  isCache?: number;

  @IsNumber()
  @IsOptional()
  isVisible?: number;

  @IsString()
  @IsOptional()
  permissionCode?: string;

  @IsString()
  @IsOptional()
  remark?: string;
}

export class UpdateMenuDto {
  @IsString()
  @IsOptional()
  menuName?: string;

  @IsString()
  @IsOptional()
  menuCode?: string;

  @IsString()
  @IsOptional()
  @IsIn(['DIRECTORY', 'MENU', 'BUTTON'])
  menuType?: string;

  @IsString()
  @IsOptional()
  parentId?: string;

  @IsString()
  @IsOptional()
  menuPath?: string;

  @IsString()
  @IsOptional()
  componentPath?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsNumber()
  @IsOptional()
  sortOrder?: number;

  @IsNumber()
  @IsOptional()
  isExternal?: number;

  @IsNumber()
  @IsOptional()
  isCache?: number;

  @IsNumber()
  @IsOptional()
  isVisible?: number;

  @IsString()
  @IsOptional()
  permissionCode?: string;

  @IsString()
  @IsOptional()
  remark?: string;

  @IsNumber()
  @IsOptional()
  status?: number;
}

export class MenuTreeDto {
  menuId: string;
  menuName: string;
  menuCode: string;
  menuType: string;
  menuPath?: string;
  componentPath?: string;
  icon?: string;
  sortOrder: number;
  isExternal: number;
  isCache: number;
  isVisible: number;
  permissionCode?: string;
  children?: MenuTreeDto[];
}
