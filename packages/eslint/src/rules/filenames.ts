import type { Rule } from "eslint";
import { appOf, inside, segments } from "../paths.js";
import { settingsOf } from "../settings.js";

/** A naming style, where `word` matches a single name. */
function style(description: string, word: string) {
  const param = `\\[(\\.\\.\\.)?${word}\\]`;

  return {
    description,
    // Folders: `name`, private `_name`, group `(name)`, params `[name]` and `[...name]`.
    folder: new RegExp(`^(${word}|_${word}|\\(${word}\\)|${param})$`),
    // Files: `name.ext` or a test `name_test.ext`; extensions are lowercase too.
    file: new RegExp(`^${word}(_test)?(\\.[a-z0-9]+)+$`),
    // Mobile routes with a parameter or an API: `[id].tsx`, `users+api.ts`.
    route: new RegExp(`^(${param}|(${word}|${param})\\+api)(\\.[a-z0-9]+)+$`),
  };
}

const styles = {
  "single-word": style("one lowercase word", "[a-z][a-z0-9]*"),
  snake_case: style("snake_case", "[a-z][a-z0-9]*(_[a-z0-9]+)*"),
};
// Model files are named after their SQL table, e.g. `auth_user.ts`.
const model = /^[a-z][a-z0-9_]*(\.[a-z0-9]+)+$/;
// Files with a fixed name in a mobile app directory.
const special =
  /^(_layout|\+html|\+middleware|\+native-intent|\+not-found)(\.[a-z0-9]+)+$/;

/** Require one naming style for every folder and file below the source root. */
export const filenames: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: { description: "Use one naming style for files and folders" },
    messages: {
      folder:
        "Folder '{{name}}' must be {{style}} (or _private, (group), [param], [...rest]).",
      file: "File '{{name}}' must be {{style}}, e.g. 'button.tsx'.",
    },
    schema: [],
  },
  create(context) {
    const { sourceRoot, router, filenames } = settingsOf(context);
    const { description, folder, file, route } = styles[filenames];

    return {
      Program(node) {
        const path = inside(sourceRoot, context.filename);

        if (path === undefined) {
          return;
        }

        const parts = segments(path);
        const name = parts.pop()!;

        for (const part of parts) {
          if (!folder.test(part)) {
            context.report({
              node,
              messageId: "folder",
              data: { name: part, style: description },
            });
          }
        }

        const isModel = parts[0] === "models";
        const inApp = inside(appOf(context), context.filename) !== undefined;
        const isMobileRoute =
          router === "mobile" &&
          inApp &&
          (special.test(name) || route.test(name));
        const isValid = isModel ? model.test(name) : file.test(name);

        if (!isValid && !isMobileRoute) {
          context.report({
            node,
            messageId: "file",
            data: { name, style: description },
          });
        }
      },
    };
  },
};
