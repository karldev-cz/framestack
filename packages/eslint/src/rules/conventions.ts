import type { Rule } from "eslint";
import { basename, relative, resolve } from "node:path";
import { conventions, inside, onImport, segments, stem } from "../paths.js";
import { resolveSettings } from "../settings.js";

// How an imported script can end: its extension, or its platform as in `./button.ios`.
const scripts = new Set([
  "js",
  "jsx",
  "cjs",
  "mjs",
  "ts",
  "tsx",
  "cts",
  "mts",
  "android",
  "ios",
  "native",
  "web",
]);

/** Whether an import loads a script, not a style, image, or other asset. */
function isScript(file: string): boolean {
  const extension = /\.([a-z0-9]+)$/.exec(file)?.[1];

  return extension === undefined || scripts.has(extension);
}

/** Forbid importing page, layout, middleware, and other route files. */
export const noConventionImports: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: { description: "Route convention files are never imported" },
    messages: {
      convention:
        "'{{name}}' is a route file loaded by the router; move shared code into a _private folder or {{lib}}.",
      mobile:
        "'{{name}}' is a route file loaded by the router; move shared code out of the route directory.",
    },
    schema: [],
  },
  create(context) {
    const settings = resolveSettings(context);
    const { appDirectory, router, sourceRoot } = settings;
    const lib = segments(
      relative(context.cwd, resolve(sourceRoot, "lib")),
    ).join("/");

    return onImport(context, settings, (node, target) => {
      const path = inside(appDirectory, target);

      if (path === undefined) {
        return;
      }

      const file = basename(target);

      // Every script in a mobile route directory is a route, even below _private folders.
      if (router === "mobile") {
        if (isScript(file)) {
          context.report({ node, messageId: "mobile", data: { name: file } });
        }

        return;
      }

      const name = stem(file);
      const isConvention = conventions.has(name);
      // Files inside _private folders are ordinary modules, whatever their name.
      const isPrivate = segments(path).some((part) => part.startsWith("_"));

      if (isConvention && !isPrivate) {
        context.report({ node, messageId: "convention", data: { name, lib } });
      }
    });
  },
};
