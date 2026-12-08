import type { Rule } from "eslint";
import { resolve } from "node:path";

const routers = ["framestack", "mobile"] as const;
const styles = ["single-word", "snake_case"] as const;

/** Where the layout rules look and what they expect, from ESLint's `settings.framestack`. */
export interface FramestackSettings {
  /** Source directory, relative to ESLint's working directory; default `src`. */
  sourceRoot?: string;
  /** Route directory, relative to `sourceRoot`; default `app`. */
  appDirectory?: string;
  /** Import prefix for `sourceRoot`, with its trailing slash; default `~/`. */
  alias?: string;
  /** Which route files to expect, `mobile` being Expo Router's; default `framestack`. */
  router?: (typeof routers)[number];
  /** How files and folders are named; default `single-word`. */
  filenames?: (typeof styles)[number];
}

/** The linted file's settings with defaults filled in and both directories absolute. */
export function resolveSettings(
  context: Rule.RuleContext,
): Required<FramestackSettings> {
  const {
    sourceRoot = "src",
    appDirectory = "app",
    alias = "~/",
    router = "framestack",
    filenames = "single-word",
  } = (context.settings.framestack ?? {}) as FramestackSettings;

  if (!alias.endsWith("/")) {
    throw new Error(
      `settings.framestack.alias must end with "/", not "${alias}"`,
    );
  }

  if (!routers.includes(router)) {
    throw new Error(
      `settings.framestack.router must be ${routers.join(" or ")}, not "${router}"`,
    );
  }

  if (!styles.includes(filenames)) {
    throw new Error(
      `settings.framestack.filenames must be ${styles.join(" or ")}, not "${filenames}"`,
    );
  }

  const root = resolve(context.cwd, sourceRoot);

  return {
    sourceRoot: root,
    appDirectory: resolve(root, appDirectory),
    alias,
    router,
    filenames,
  };
}
