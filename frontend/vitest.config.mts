import { defineConfig } from 'vitest/config';

// The `@/` paths in tsconfig.json.
export default defineConfig({ resolve: { tsconfigPaths: true } });
