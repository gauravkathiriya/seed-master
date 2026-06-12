import { faker } from '@faker-js/faker';
import { RecordGenerator } from '../../types';

const ADDRESS_TYPES = ['home', 'work', 'billing', 'shipping'];

export const addressesGenerator: RecordGenerator = () => ({
  id: faker.string.uuid(),
  userId: faker.string.uuid(),
  street: faker.location.streetAddress(),
  city: faker.location.city(),
  state: faker.location.state(),
  country: faker.location.country(),
  zip: faker.location.zipCode(),
  latitude: parseFloat(faker.location.latitude().toString()),
  longitude: parseFloat(faker.location.longitude().toString()),
  type: faker.helpers.arrayElement(ADDRESS_TYPES),
  isPrimary: faker.datatype.boolean(0.3),
  createdAt: faker.date.past({ years: 2 }).toISOString(),
});
