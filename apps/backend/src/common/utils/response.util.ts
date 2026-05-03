/**
 * 响应工具类
 * 用于统一封装API响应格式
 */

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data?: T;
  timestamp: string;
}

export class ResponseUtil {
  /**
   * 成功响应
   */
  static success<T>(data?: T, message = 'success'): ApiResponse<T> {
    return {
      code: 0,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 失败响应
   */
  static error(code: number, message: string): ApiResponse {
    return {
      code,
      message,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 分页响应
   */
  static paginate<T>(
    data: T[],
    total: number,
    page: number,
    pageSize: number,
  ): ApiResponse<{
    list: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    return this.success({
      list: data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  }
}
