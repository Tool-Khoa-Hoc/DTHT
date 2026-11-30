import fs from 'node:fs';
import { groupHistories } from '../src/lib/admission/cutoffs.js';

const { records } = JSON.parse(fs.readFileSync(new URL('../public/data/admissions/cutoffs.json', import.meta.url), 'utf8'));
const rounds = Number(process.env.BENCH_ROUNDS || (process.env.RUST_ANYTHING_CAPTURE ? 1 : 10000));
let groups = 0;
for (let i = 0; i < rounds; i++) groups += groupHistories(records).length;
console.log(`records=${records.length} rounds=${rounds} groups=${groups}`);
