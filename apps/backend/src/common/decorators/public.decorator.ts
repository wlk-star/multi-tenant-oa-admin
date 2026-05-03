import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * 公开接口装饰器
 * 标记不需要认证的接口
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
