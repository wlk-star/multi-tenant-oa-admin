import { ConfigService } from '@nestjs/config';
import { Connection, ConnectionOptions, createConnection } from 'mysql2/promise';

type MySqlConnectionFactory = (
  options: ConnectionOptions,
) => Promise<Connection>;

const escapeIdentifier = (value: string) => value.replaceAll('`', '``');

export const ensureDevelopmentDatabaseExists = async (
  configService: ConfigService,
  connectionFactory: MySqlConnectionFactory = createConnection,
) => {
  if (configService.get<string>('NODE_ENV') !== 'development') {
    return;
  }

  const database = configService.get<string>('DB_DATABASE', 'oa_system');
  const connection = await connectionFactory({
    host: configService.get<string>('DB_HOST', 'localhost'),
    port: configService.get<number>('DB_PORT', 3306),
    user: configService.get<string>('DB_USERNAME', 'root'),
    password: configService.get<string>('DB_PASSWORD', 'password'),
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${escapeIdentifier(database)}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }
};
