import { faker } from '@faker-js/faker';

export function resolveFaker(fakerPath: string): unknown {
  try {
    const path = fakerPath.startsWith('faker.') ? fakerPath.slice(6) : fakerPath;

    const parenIndex = path.indexOf('(');

    if (parenIndex === -1) {
      const parts = path.split('.');
      let current: any = faker;

      for (const part of parts) {
        if (current == null || !(part in current)) {
          throw new Error(`faker.${path} is not a valid path`);
        }
        current = current[part];
      }

      if (typeof current === 'function') {
        return current.call(null);
      }
      return current;
    } else {
      const methodPath = path.slice(0, parenIndex).trim();
      const argsStr = path.slice(parenIndex + 1, path.lastIndexOf(')')).trim();

      const parts = methodPath.split('.');
      let current: any = faker;
      let parent: any = null;

      for (const part of parts) {
        if (current == null || !(part in current)) {
          throw new Error(`faker.${methodPath} is not a valid path`);
        }
        parent = current;
        current = current[part];
      }

      if (typeof current !== 'function') {
        throw new Error(`faker.${methodPath} is not a function`);
      }

      let args: unknown[] = [];
      if (argsStr.length > 0) {
        const parsed = new Function(`return [${argsStr}]`)();
        args = Array.isArray(parsed) ? parsed : [parsed];
      }

      return current.apply(parent, args);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`[faker-resolver] Failed to resolve "${fakerPath}": ${message}`);
  }
}
