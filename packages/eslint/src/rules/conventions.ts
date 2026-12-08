import type { Rule } from "eslint";
import { basename, relative, resolve } from "node:path";
import { conventions, inside, onImport, segments, stem } from "../paths.js";
import { resolveSettings } from "../settings.js";

// Styles, images, and other files the mobile router ignores: any extension but a script's or a platform's.
const asset = /\.(?!([cm]?[jt]sx?|ios|android|native|web)$)[a-z0-9]+$/;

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
        if (!asset.test(file)) {
          context.report({ node, messageId: "mobile", data: { name: file } });
        }

        return;
      }

      const name = stem(file);

      // Files inside _private folders are ordinary modules, whatever their name.
      if (
        conventions.has(name) &&
        !segments(path).some((part) => part.startsWith("_"))
      ) {
        context.report({ node, messageId: "convention", data: { name, lib } });
      }
    });
  },
};
