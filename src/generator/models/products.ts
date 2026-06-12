import { faker } from '@faker-js/faker';
import { RecordGenerator } from '../../types';

export const productsGenerator: RecordGenerator = () => ({
  id: faker.string.uuid(),
  title: faker.commerce.productName(),
  price: parseFloat(faker.commerce.price({ min: 1, max: 9999, dec: 2 })),
  category: faker.commerce.department(),
  stock: faker.number.int({ min: 0, max: 10000 }),
  sku: `SKU-${faker.string.alphanumeric({ length: 8, casing: 'upper' })}`,
  description: faker.commerce.productDescription(),
  imageUrl: faker.image.url({ width: 640, height: 480 }),
  createdAt: faker.date.past({ years: 2 }).toISOString(),
});
