import type { Rule } from "eslint";

import { inside, onImport } from "../paths.js";
import { resolveSettings } from "../settings.js";

/** Require alias imports such as `~/` instead of climbing out of a folder with `../`. */
export const absoluteImports: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: { description: "Import through the alias instead of ../" },
    messages: {
      parent: "Import '{{source}}' through {{alias}} instead of ../.",
      outside:
        "'{{source}}' is outside the source root; import it as a package instead of through ../.",
    },
    schema: [],
  },
  create(context) {
    const settings = resolveSettings(context);
    const { alias, sourceRoot } = settings;

    return onImport(context, settings, (node, target) => {
      const source = (node as { value?: unknown }).value;

      if (typeof source !== "string" || !source.startsWith("../")) {
        return;
      }

      // The alias only reaches files below the source root.
      const isReachable = inside(sourceRoot, target) !== undefined;

      context.report({
        node,
        messageId: isReachable ? "parent" : "outside",
        data: { source, alias },
      });
    });
  },
};
