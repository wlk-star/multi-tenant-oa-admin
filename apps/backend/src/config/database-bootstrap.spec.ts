import { ConfigService } from '@nestjs/config';
import { ensureDevelopmentDatabaseExists } from './database-bootstrap';

type MockConnection = {
  query: jest.Mock<Promise<unknown>, [string]>;
  end: jest.Mock<Promise<void>, []>;
};

describe('ensureDevelopmentDatabaseExists', () => {
  const createConfigService = (
    values: Record<string, string | number | undefined>,
  ) =>
    ({
      get: <T>(key: string, defaultValue?: T) =>
        (values[key] as T | undefined) ?? defaultValue,
    }) as ConfigService;

  const createConnection = (): MockConnection => ({
    query: jest.fn().mockResolvedValue(undefined),
    end: jest.fn().mockResolvedValue(undefined),
  });

  it('creates the configured database in development', async () => {
    const configService = createConfigService({
      NODE_ENV: 'development',
      DB_HOST: '127.0.0.1',
      DB_PORT: 3306,
      DB_USERNAME: 'root',
      DB_PASSWORD: 'secret',
      DB_DATABASE: 'oa_system',
    });
    const connection = createConnection();
    const createConnectionMock = jest.fn().mockResolvedValue(connection);

    await ensureDevelopmentDatabaseExists(
      configService,
      createConnectionMock,
    );

    expect(createConnectionMock).toHaveBeenCalledWith({
      host: '127.0.0.1',
      password: 'secret',
      port: 3306,
      user: 'root',
    });
    expect(connection.query).toHaveBeenCalledWith(
      'CREATE DATABASE IF NOT EXISTS `oa_system` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
    );
    expect(connection.end).toHaveBeenCalled();
  });

  it('does nothing outside development', async () => {
    const configService = createConfigService({
      NODE_ENV: 'production',
      DB_DATABASE: 'oa_system',
    });
    const createConnectionMock = jest.fn();

    await ensureDevelopmentDatabaseExists(
      configService,
      createConnectionMock,
    );

    expect(createConnectionMock).not.toHaveBeenCalled();
  });
});
