import { benchmarkPages } from './benchmark.mjs';
import { benchmarks } from './benchmark-data/index.mjs';
import { examplePages } from './examples.mjs';

export const showcasePages = [...benchmarkPages(benchmarks), ...examplePages()];
