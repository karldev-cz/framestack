import type { Rule } from "eslint";
import { inside, segments } from "../paths.js";
import { resolveSettings } from "../settings.js";

const extensions = "(\\.[a-z0-9]+)+";
// Model files are named after their SQL table, e.g. `auth_user.ts`.
const model = new RegExp(`^[a-z][a-z0-9_]*${extensions}$`);

/** A pattern matching any of the given ones. */
function either(...patterns: string[]): string {
  return `(${patterns.join("|")})`;
}

/** A naming style's description and patterns, where `word` matches a single name. */
function style(description: string, word: string) {
  const hidden = `_${word}`;
  const group = `\\(${word}\\)`;
  const param = either(`\\[${word}\\]`, `\\[\\.\\.\\.${word}\\]`);
  // Folders: `name`, private `_name`, group `(name)`, params `[name]` and `[...name]`.
  const folder = either(word, hidden, group, param);
  // Files: `name.ext` or a test `name_test.ext`; extensions are lowercase too.
  const file = either(word, `${word}_test`);

  // Mobile routes also allow groups that share screens, `(home,search)`, and
  // the files `_layout.tsx`, `+html.tsx`, `[id].tsx`, and `users+api.ts`.
  const shared = `\\(${word}(,${word})+\\)`;
  const special = either(
    "_layout",
    "\\+html",
    "\\+middleware",
    "\\+native-intent",
    "\\+not-found",
  );
  const api = `${either(word, param)}\\+api`;

  return {
    description,
    standard: {
      folder: new RegExp(`^${folder}$`),
      file: new RegExp(`^${file}${extensions}$`),
    },
    mobile: {
      folder: new RegExp(`^${either(folder, shared)}$`),
      file: new RegExp(`^${either(file, special, param, api)}${extensions}$`),
    },
  };
}

const styles = {
  "single-word": style("one lowercase word", "[a-z][a-z0-9]*"),
  snake_case: style("snake_case", "[a-z][a-z0-9]*(_[a-z0-9]+)*"),
};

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
    const { description, standard, mobile } = styles[settings.filenames];

    return {
      Program(node) {
        const path = inside(sourceRoot, context.filename);

        if (path === undefined) {
          return;
        }

        const parts = segments(path);
        const name = parts.pop()!;
        const isModel = parts[0] === "models";
        const isRoute = inside(appDirectory, context.filename) !== undefined;

        const allowed = isRoute && router === "mobile" ? mobile : standard;
        const file = isModel ? model : allowed.file;

        for (const part of parts) {
          if (!allowed.folder.test(part)) {
            context.report({
              node,
              messageId: "folder",
              data: { name: part, style: description },
            });
          }
        }

        if (!file.test(name)) {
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
