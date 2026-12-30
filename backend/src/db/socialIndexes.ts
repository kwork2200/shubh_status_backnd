import { User } from '../models/User';
import { connectDb, disconnectDb } from './mongoose';

async function migrate() {
  await connectDb();
  try {
    // Build replacement unique indexes before removing the old phone-only restriction.
    await User.init();
    const indexes = await User.collection.indexes();
    const replacement = indexes.find(i => i.name === 'phone_unique_string' && i.unique);
    const legacy = indexes.find(i => i.name === 'phone_1' && i.unique && !i.partialFilterExpression);
    if (legacy && replacement) await User.collection.dropIndex('phone_1');
    console.log('Social login indexes ready');
  } finally {
    await disconnectDb();
  }
}
migrate().catch(error => { console.error(error); process.exitCode = 1; });
