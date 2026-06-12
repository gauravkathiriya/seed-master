import { faker } from '@faker-js/faker';
import { RecordGenerator } from '../../types';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export const ordersGenerator: RecordGenerator = () => {
  const itemCount = faker.number.int({ min: 1, max: 5 });
  const items = Array.from({ length: itemCount }, () => ({
    productId: faker.string.uuid(),
    name: faker.commerce.productName(),
    qty: faker.number.int({ min: 1, max: 10 }),
    price: parseFloat(faker.commerce.price({ min: 1, max: 500, dec: 2 })),
  }));
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  return {
    id: faker.string.uuid(),
    orderId: `ORD-${faker.string.alphanumeric({ length: 10, casing: 'upper' })}`,
    userId: faker.string.uuid(),
    total: parseFloat(total.toFixed(2)),
    status: faker.helpers.arrayElement(ORDER_STATUSES),
    items: JSON.stringify(items),
    createdAt: faker.date.past({ years: 1 }).toISOString(),
  };
};
