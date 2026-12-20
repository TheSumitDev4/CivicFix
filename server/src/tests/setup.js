import { beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let usingInMemoryServer = false;

const TEST_DB_NAME_PATTERN = /(?:^|[-_])test(?:[-_]|$)/i;

/**
 * Extract the database name from a MongoDB connection URI without connecting.
 */
export function extractDatabaseName(uri) {
  if (typeof uri !== 'string' || !uri.trim()) {
    return '';
  }
  const withoutQuery = uri.trim().split('?')[0];
  const schemeEnd = withoutQuery.indexOf('://');
  if (schemeEnd === -1) {
    return '';
  }
  const afterScheme = withoutQuery.slice(schemeEnd + 3);
  const slashIndex = afterScheme.indexOf('/');
  if (slashIndex === -1) {
    return '';
  }
  return decodeURIComponent(afterScheme.slice(slashIndex + 1)).trim();
}

/**
 * Refuse to run tests against any external database that is not explicitly a dedicated test DB.
 */
export function assertSafeTestDatabaseUri(testUri, appUri = process.env.MONGODB_URI) {
  if (typeof testUri !== 'string' || !testUri.trim()) {
    throw new Error('MONGODB_TEST_URI must be a non-empty MongoDB connection string.');
  }

  const normalizedTestUri = testUri.trim();
  const normalizedAppUri = typeof appUri === 'string' ? appUri.trim() : '';

  if (normalizedAppUri && normalizedTestUri === normalizedAppUri) {
    throw new Error(
      'Refusing to run tests: MONGODB_TEST_URI must not match MONGODB_URI.'
    );
  }

  const dbName = extractDatabaseName(normalizedTestUri);
  if (!dbName || !TEST_DB_NAME_PATTERN.test(dbName)) {
    throw new Error(
      `Refusing to run tests against "${dbName || '<unspecified>'}". ` +
        'MONGODB_TEST_URI must explicitly point to a dedicated test database whose name includes a "test" segment (e.g., civicfix_test or civicfix-test).'
    );
  }

  return dbName;
}

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'civicfix_test_only_jwt_secret_key_for_vitest_suite';
  process.env.JWT_EXPIRES_IN = '1d';

  const externalTestUri = process.env.MONGODB_TEST_URI;
  if (externalTestUri) {
    const expectedDbName = assertSafeTestDatabaseUri(externalTestUri, process.env.MONGODB_URI);
    await mongoose.connect(externalTestUri);
    const actualDbName = mongoose.connection.name;
    if (!TEST_DB_NAME_PATTERN.test(actualDbName) || actualDbName !== expectedDbName) {
      await mongoose.disconnect();
      throw new Error(
        `Refusing to run tests: connected database "${actualDbName}" is not a verified test database.`
      );
    }
    usingInMemoryServer = false;
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    usingInMemoryServer = true;
  }
});

afterEach(async () => {
  if (!usingInMemoryServer && !TEST_DB_NAME_PATTERN.test(mongoose.connection.name || '')) {
    throw new Error(
      `Refusing to clear collections: connected database "${mongoose.connection.name}" is not a dedicated test database.`
    );
  }
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
});
