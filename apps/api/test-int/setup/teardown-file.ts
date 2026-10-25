import { afterAll } from 'vitest';
import { endIsolationPool } from '@testint/support/isolation';

afterAll(endIsolationPool);
