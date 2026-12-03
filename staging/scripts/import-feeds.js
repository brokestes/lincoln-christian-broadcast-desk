import { migrate, getPool, closePool } from '../src/db.js';
import { importFeeds } from '../src/import.js';
import { fileURLToPath } from 'node:url';
const root = process.env.FEED_ROOT || fileURLToPath(new URL('../../', import.meta.url));
await migrate();
console.log(JSON.stringify(await importFeeds(getPool(), root, 'cli'), null, 2));
await closePool();
