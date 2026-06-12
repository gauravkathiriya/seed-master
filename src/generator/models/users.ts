import { faker } from '@faker-js/faker';
import { RecordGenerator } from '../../types';

export const usersGenerator: RecordGenerator = () => ({
  id: faker.string.uuid(),
  name: faker.person.fullName(),
  email: faker.internet.email().toLowerCase(),
  phone: faker.phone.number(),
  passwordHash: faker.string.hexadecimal({ length: 64, casing: 'lower', prefix: '' }),
  avatar: faker.image.avatar(),
  createdAt: faker.date.past({ years: 3 }).toISOString(),
});
