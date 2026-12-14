import { argv } from 'node:process';
import { greet } from '../index.js';

// CLI tool: node dist/tools/greet.js [name]
console.log(greet(argv[2] ?? 'world'));
