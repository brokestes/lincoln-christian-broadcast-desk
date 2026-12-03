import { migrate, closePool } from '../src/db.js';
await migrate(); console.log('schema ok'); await closePool();
