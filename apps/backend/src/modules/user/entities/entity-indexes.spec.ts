import { DataSource } from 'typeorm';
import { User } from './user.entity';
import { Role } from '../../permission/entities/role.entity';
import { Permission } from '../../permission/entities/permission.entity';
import { Menu } from '../../menu/entities/menu.entity';

describe('entity indexes', () => {
  it('does not define duplicate indexes for unique identifiers', async () => {
    const dataSource = new DataSource({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'password',
      database: 'oa_system',
      entities: [User, Role, Permission, Menu],
    });

    await (dataSource as never).buildMetadatas();

    const userMetadata = dataSource.getMetadata(User);
    const roleMetadata = dataSource.getMetadata(Role);
    const permissionMetadata = dataSource.getMetadata(Permission);
    const menuMetadata = dataSource.getMetadata(Menu);

    expect(
      userMetadata.indices.filter((index) =>
        ['userId', 'username'].includes(index.columns[0]?.propertyName),
      ),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          isUnique: true,
          columns: expect.arrayContaining([
            expect.objectContaining({ propertyName: 'userId' }),
          ]),
        }),
        expect.objectContaining({
          isUnique: true,
          columns: expect.arrayContaining([
            expect.objectContaining({ propertyName: 'username' }),
          ]),
        }),
      ]),
    );
    expect(
      roleMetadata.indices.filter((index) => index.columns[0]?.propertyName === 'roleId'),
    ).toEqual([
      expect.objectContaining({ isUnique: true }),
    ]);
    expect(
      permissionMetadata.indices.filter(
        (index) => index.columns[0]?.propertyName === 'permissionId',
      ),
    ).toEqual([
      expect.objectContaining({ isUnique: true }),
    ]);
    expect(
      menuMetadata.indices.filter((index) => index.columns[0]?.propertyName === 'menuId'),
    ).toEqual([
      expect.objectContaining({ isUnique: true }),
    ]);
  });
});
