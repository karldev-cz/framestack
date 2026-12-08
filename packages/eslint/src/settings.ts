import type { Rule } from "eslint";
import { resolve } from "node:path";

/** Layout settings, read from ESLint's `settings.framestack`. */
export interface FramestackSettings {
  /** Source directory, relative to ESLint's working directory; default `src`. */
  sourceRoot?: string;
  /** Import prefix for `sourceRoot`, with its trailing slash; default `~/`. */
  alias?: string;
  /** Which route files to expect, `mobile` being Expo Router's; default `framestack`. */
  router?: "framestack" | "mobile";
  /** How files and folders are named; default `single-word`. */
  filenames?: "single-word" | "snake_case";
}

/** The linted file's settings, with defaults and an absolute source root. */
export function settingsOf(
  context: Rule.RuleContext,
): Required<FramestackSettings> {
  const settings = (context.settings.framestack ?? {}) as FramestackSettings;

  return {
    sourceRoot: resolve(context.cwd, settings.sourceRoot ?? "src"),
    alias: settings.alias ?? "~/",
    router: settings.router ?? "framestack",
    filenames: settings.filenames ?? "single-word",
  };
}
