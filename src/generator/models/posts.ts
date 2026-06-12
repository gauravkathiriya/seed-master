import { faker } from '@faker-js/faker';
import { RecordGenerator } from '../../types';

export const postsGenerator: RecordGenerator = () => {
  const title = faker.lorem.sentence({ min: 4, max: 10 });
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80);

  const tagCount = faker.number.int({ min: 1, max: 5 });
  const tags = Array.from({ length: tagCount }, () => faker.lorem.word());

  return {
    id: faker.string.uuid(),
    title: title.replace(/\.$/, ''),
    slug,
    body: faker.lorem.paragraphs({ min: 2, max: 5 }),
    authorId: faker.string.uuid(),
    tags: JSON.stringify(tags),
    published: faker.datatype.boolean(0.8),
    publishedAt: faker.date.past({ years: 2 }).toISOString(),
    createdAt: faker.date.past({ years: 3 }).toISOString(),
  };
};
