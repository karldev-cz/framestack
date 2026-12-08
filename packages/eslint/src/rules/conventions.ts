import type { Rule } from "eslint";
import { basename } from "node:path";
import {
  appOf,
  conventions,
  inside,
  onImport,
  segments,
  stem,
} from "../paths.js";
import { settingsOf } from "../settings.js";

/** Forbid importing page, layout, middleware, and other route files. */
export const noConventionImports: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: { description: "Route convention files are never imported" },
    messages: {
      convention:
        "'{{name}}' is a route file loaded by the router; move shared code into a _private folder or src/lib.",
      mobile:
        "'{{name}}' is a route file loaded by the router; move shared code out of the route directory.",
    },
    schema: [],
  },
  create(context) {
    const app = appOf(context);
    const isMobile = settingsOf(context).router === "mobile";

    return onImport(context, (node, target) => {
      const path = inside(app, target);

      if (path === undefined) {
        return;
      }

      const name = stem(basename(target));

      // Every file in a mobile app directory is a route.
      if (isMobile) {
        context.report({ node, messageId: "mobile", data: { name } });
        return;
      }

      // Files inside _private folders are ordinary modules, whatever their name.
      const isPrivate = segments(path).some((part) => part.startsWith("_"));

      if (conventions.has(name) && !isPrivate) {
        context.report({ node, messageId: "convention", data: { name } });
      }
    });
  },
};
