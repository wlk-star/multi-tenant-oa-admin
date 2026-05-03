const useGlobalPipes = jest.fn();
const useGlobalInterceptors = jest.fn();
const enableCors = jest.fn();
const listen = jest.fn().mockResolvedValue(undefined);
const get = jest.fn().mockReturnValue({
  get: jest.fn().mockReturnValue(3000),
});

jest.mock('@nestjs/core', () => ({
  NestFactory: {
    create: jest.fn().mockResolvedValue({
      useGlobalPipes,
      useGlobalInterceptors,
      enableCors,
      listen,
      get,
    }),
  },
}));

describe('bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers the global response interceptor', async () => {
    require('./main');
    await new Promise(process.nextTick);

    expect(useGlobalInterceptors).toHaveBeenCalledTimes(1);
  });
});
