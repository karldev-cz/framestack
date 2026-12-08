import type { Rule } from "eslint";
import { inside, segments } from "../paths.js";
import { resolveSettings } from "../settings.js";

/** The patterns of a naming style, from its description and the pattern of one name. */
function style(description: string, word: string) {
  const param = `\\[(\\.\\.\\.)?${word}\\]`;

  return {
    description,
    // Folders: `name`, private `_name`, group `(name)`, params `[name]` and `[...name]`.
    folder: new RegExp(`^(${word}|_${word}|\\(${word}\\)|${param})$`),
    // Files: `name.ext` or a test `name_test.ext`; extensions are lowercase too.
    file: new RegExp(`^${word}(_test)?(\\.[a-z0-9]+)+$`),
    // Mobile folders that share routes between groups: `(home,search)`.
    group: new RegExp(`^\\(${word}(,${word})+\\)$`),
    // Mobile route files: `_layout.tsx`, `+html.tsx`, `[id].tsx`, `users+api.ts`.
    route: new RegExp(
      `^(_layout|\\+(not-found|html|native-intent|middleware)|${param}|(${word}|${param})\\+api)(\\.[a-z0-9]+)+$`,
    ),
  };
}

const styles = {
  "single-word": style("one lowercase word", "[a-z][a-z0-9]*"),
  snake_case: style("snake_case", "[a-z][a-z0-9]*(_[a-z0-9]+)*"),
};
// Model files are named after their SQL table, e.g. `auth_user.ts`.
const model = /^[a-z][a-z0-9_]*(\.[a-z0-9]+)+$/;

/** Require the configured naming style for every folder and file below the source root. */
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
    const settings = resolveSettings(context);
    const { appDirectory, router, sourceRoot } = settings;
    const { description, folder, file, group, route } =
      styles[settings.filenames];

    return {
      Program(node) {
        const path = inside(sourceRoot, context.filename);

        if (path === undefined) {
          return;
        }

        const mobile =
          router === "mobile" &&
          inside(appDirectory, context.filename) !== undefined;
        const parts = segments(path);
        const name = parts.pop()!;

        for (const part of parts) {
          if (!folder.test(part) && !(mobile && group.test(part))) {
            context.report({
              node,
              messageId: "folder",
              data: { name: part, style: description },
            });
          }
        }

        const valid = parts[0] === "models" ? model : file;

        if (!valid.test(name) && !(mobile && route.test(name))) {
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
