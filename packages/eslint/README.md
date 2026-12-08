# @opentyped/framestack-eslint

```js
// eslint.config.js
import framestack from "@opentyped/framestack-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig([...framestack]);
```

## Other layouts

The config above checks `src/`. To check another folder, such as a mobile app in a monorepo, use the plugin with `settings.framestack`:

```js
import { plugin as framestack } from "@opentyped/framestack-eslint";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  {
    files: ["apps/mobile/{app,components,hooks,lib}/**/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    plugins: { framestack },
    settings: {
      framestack: {
        sourceRoot: "apps/mobile",
        alias: "@/",
        router: "mobile",
        filenames: "snake_case",
      },
    },
    rules: {
      "framestack/absolute-imports": "error",
      "framestack/filenames": "error",
      "framestack/no-convention-imports": "error",
      "framestack/import-scope": "error",
    },
  },
]);
```

| Setting        | Default         | Meaning                                                     |
| -------------- | --------------- | ----------------------------------------------------------- |
| `sourceRoot`   | `"src"`         | Source directory, relative to where ESLint runs             |
| `appDirectory` | `"app"`         | Route directory, relative to `sourceRoot`                   |
| `alias`        | `"~/"`          | Import prefix for `sourceRoot`, with its trailing slash     |
| `router`       | `"framestack"`  | `"framestack"`, or `"mobile"` for Expo Router's route files |
| `filenames`    | `"single-word"` | `"single-word"` or `"snake_case"`                           |
