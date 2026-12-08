import assert from "node:assert/strict";
import { Linter, RuleTester } from "eslint";
import { describe, it } from "node:test";
import { resolve } from "node:path";
import tseslint from "typescript-eslint";
import { type FramestackSettings, plugin } from "../dist/index.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester();
const rules = plugin.rules!;
/** An absolute path in the project the rules lint. */
const at = (path: string) => resolve(process.cwd(), path);
const code = `export {};`;

tester.run("filenames", rules.filenames as never, {
  valid: [
    "src/index.ts",
    "src/lib/db.ts",
    "src/models/main.d.ts",
    "src/app/page.tsx",
    "src/app/(shop)/cart/page.tsx",
    "src/app/todos/[id]/page.tsx",
    "src/app/docs/[...slug]/page.tsx",
    "src/app/home/_components/button.tsx",
    "src/lib/db_test.ts",
    "src/models/auth_user.ts",
    // Outside src/ nothing is checked.
    "vite.config.ts",
    "scripts/Generate-Types.ts",
  ].map((path) => ({ code, filename: at(path) })),
  invalid: [
    ["src/app/TodoForm.tsx", "file"],
    ["src/lib/date-utils.ts", "file"],
    ["src/lib/date_utils.ts", "file"],
    ["src/models/AuthUser.ts", "file"],
    ["src/app/user-settings/page.tsx", "folder"],
    ["src/app/Components/button.tsx", "folder"],
    ["src/app/__private/button.tsx", "folder"],
    ["src/app/[userId]/page.tsx", "folder"],
  ].map(([path, messageId]) => ({
    code,
    filename: at(path!),
    errors: [{ messageId: messageId! }],
  })),
});

tester.run("no-convention-imports", rules["no-convention-imports"] as never, {
  valid: [
    {
      code: `import "./_components/page";`,
      filename: at("src/app/home/page.tsx"),
    },
    { code: `import "./form";`, filename: at("src/app/page.tsx") },
    { code: `import "../lib/page";`, filename: at("src/app/page.tsx") },
  ],
  invalid: [
    `import Page from "./page";`,
    `import { loader } from "./home/page.tsx";`,
    `export * from "./layout";`,
    `const m = import("./middleware");`,
    `import { GET } from "./api/route";`,
  ].map((source) => ({
    code: source,
    filename: at("src/app/form.tsx"),
    errors: [{ messageId: "convention" }],
  })),
});

tester.run("import-scope", rules["import-scope"] as never, {
  valid: [
    // Deeper code may import shallower code.
    ["src/app/home/_components/b.tsx", "../../a"],
    ["src/app/home/page.tsx", "./_components/b"],
    ["src/app/home/settings/page.tsx", "../_components/b"],
    ["src/app/home/_components/b.tsx", "./c"],
    ["src/app/page.tsx", "./_components/a"],
    // Anything may import src/lib.
    ["src/app/page.tsx", "../lib/db"],
  ].map(([filename, source]) => ({
    code: `import x from "${source}";`,
    filename: at(filename!),
  })),
  invalid: [
    // Shallower code may not reach into a deeper route, nor a sibling.
    ["src/app/a.tsx", "./home/_components/b", "deeper"],
    ["src/app/_components/a.tsx", "../home/b", "deeper"],
    ["src/app/about/page.tsx", "../home/_components/b", "deeper"],
    ["src/lib/db.ts", "../app/a", "outside"],
  ].map(([filename, source, messageId]) => ({
    code: `import x from "${source}";`,
    filename: at(filename!),
    errors: [{ messageId: messageId! }],
  })),
});

tester.run("absolute-imports", rules["absolute-imports"] as never, {
  valid: [
    `import "~/lib/db";`,
    `import "./style.css";`,
    `import "express";`,
  ].map((source) => ({ code: source, filename: at("src/app/page.tsx") })),
  invalid: [
    {
      code: `import { env } from "../env";`,
      filename: at("src/lib/db.ts"),
      errors: [{ messageId: "parent" }],
    },
  ],
});

tester.run("import-scope with ~/", rules["import-scope"] as never, {
  valid: [
    { code: `import a from "~/app/a";`, filename: at("src/app/home/page.tsx") },
  ],
  invalid: [
    {
      code: `import b from "~/app/home/_components/b";`,
      filename: at("src/app/a.tsx"),
      errors: [{ messageId: "deeper" }],
    },
    {
      code: `import a from "~/app/a";`,
      filename: at("src/lib/db.ts"),
      errors: [{ messageId: "outside" }],
    },
  ],
});

/** A mobile app in a monorepo. */
const settings = {
  sourceRoot: "apps/mobile",
  alias: "@/",
  router: "mobile",
  filenames: "snake_case",
} satisfies FramestackSettings;
const mobile = new RuleTester({
  settings: { framestack: settings },
  languageOptions: { parser: tseslint.parser },
});

mobile.run("mobile filenames", rules.filenames as never, {
  valid: [
    "apps/mobile/components/account_card.tsx",
    "apps/mobile/components/account_details/card.tsx",
    "apps/mobile/app/index.tsx",
    "apps/mobile/app/_layout.tsx",
    "apps/mobile/app/_layout.ios.tsx",
    "apps/mobile/app/+not-found.tsx",
    "apps/mobile/app/+html.tsx",
    "apps/mobile/app/+native-intent.tsx",
    "apps/mobile/app/+middleware.ts",
    "apps/mobile/app/(sign_in)/index.tsx",
    "apps/mobile/app/(home,search_all)/index.tsx",
    "apps/mobile/app/[user_id].tsx",
    "apps/mobile/app/[user_id]/index.tsx",
    "apps/mobile/app/[...rest_path].tsx",
    "apps/mobile/app/[...rest_path]/index.tsx",
    "apps/mobile/app/user_info+api.ts",
    "apps/mobile/app/[user_id]+api.ts",
    "apps/mobile/app/[...rest_path]+api.ts",
    // The configured source root is the only tree checked by this rule.
    "apps/server/src/SomeFile.ts",
    "src/SomeFile.ts",
  ].map((filename) => ({ code, filename: at(filename) })),
  invalid: [
    ["apps/mobile/components/AccountCard.tsx", "file"],
    ["apps/mobile/components/account-card.tsx", "file"],
    ["apps/mobile/components/account__card.tsx", "file"],
    ["apps/mobile/components/AccountDetails/card.tsx", "folder"],
    ["apps/mobile/app/(sign__in)/index.tsx", "folder"],
    ["apps/mobile/app/(home,)/index.tsx", "folder"],
    ["apps/mobile/app/(home,signIn)/index.tsx", "folder"],
    ["apps/mobile/app/[userId]/index.tsx", "folder"],
    ["apps/mobile/app/[userId].tsx", "file"],
    // Mobile exceptions must not leak outside the route tree.
    ["apps/mobile/components/(home,search)/card.tsx", "folder"],
    ["apps/mobile/components/_layout.tsx", "file"],
    ["apps/mobile/components/+not-found.tsx", "file"],
    ["apps/mobile/components/[user_id].tsx", "file"],
    ["apps/mobile/app/+unknown.tsx", "file"],
  ].map(([filename, messageId]) => ({
    code,
    filename: at(filename!),
    errors: [{ messageId: messageId! }],
  })),
});

mobile.run("mobile route imports", rules["no-convention-imports"] as never, {
  valid: [
    `import "@/components/account_card";`,
    `export * from "@/lib/utils";`,
    `const m = import("@/hooks/client");`,
    `type Props = import("@/components/account_card").Props;`,
    `import "expo-router";`,
    `import "@/application/utils";`,
    // Only scripts are routes.
    `import "./global.css";`,
    `import logo from "./logo.png";`,
  ].map((source) => ({
    code: source,
    filename: at("apps/mobile/app/index.tsx"),
  })),
  invalid: [
    `import "@/app/index";`,
    `import "@/app/index.tsx";`,
    `import "@/app/index.ios";`,
    `import "@/app/[...rest]";`,
    `import "@/app/_layout";`,
    `import "@/app/(sign_in)/index";`,
    `import "@/app/_private/helper";`,
    `import "../app/index";`,
    `export * from "@/app/index";`,
    `export { default } from "@/app/index";`,
    `const m = import("@/app/index");`,
    `import type { Props } from "@/app/index";`,
    `type Props = import("@/app/index").Props;`,
    `type Route = typeof import("@/app/index");`,
  ].map((source) => ({
    code: source,
    filename: at("apps/mobile/components/card.tsx"),
    errors: [{ messageId: "mobile" }],
  })),
});

mobile.run("mobile absolute imports", rules["absolute-imports"] as never, {
  valid: [
    `import "@/lib/utils";`,
    `import "./card";`,
    `import "react-native";`,
    `type Props = import("@/components/card").Props;`,
  ].map((source) => ({
    code: source,
    filename: at("apps/mobile/app/index.tsx"),
  })),
  invalid: [
    ...[
      `import "../lib/utils";`,
      `export * from "../lib/utils";`,
      `export { value } from "../lib/utils";`,
      `const m = import("../lib/utils");`,
      `import type { Value } from "../lib/utils";`,
      `type Value = import("../lib/utils").Value;`,
    ].map((source) => ({
      code: source,
      filename: at("apps/mobile/app/index.tsx"),
      errors: [
        { messageId: "parent", data: { source: "../lib/utils", alias: "@/" } },
      ],
    })),
    // The alias cannot reach another package.
    {
      code: `import "../../../packages/api/client";`,
      filename: at("apps/mobile/app/index.tsx"),
      errors: [{ messageId: "outside" }],
    },
  ],
});

const custom = new RuleTester({
  settings: {
    framestack: {
      sourceRoot: "apps/web/source",
      appDirectory: "routes",
      alias: "#app/",
    } satisfies FramestackSettings,
  },
  languageOptions: { parser: tseslint.parser },
});

custom.run("configured route scope", rules["import-scope"] as never, {
  valid: [
    ["apps/web/source/routes/home/page.tsx", "#app/routes/_components/button"],
    ["apps/web/source/routes/home/page.tsx", "#app/lib/utils"],
    ["apps/web/source/lib/utils.ts", "#app/routesibling/helper"],
  ].map(([filename, source]) => ({
    code: `import "${source}";`,
    filename: at(filename!),
  })),
  invalid: [
    [
      "apps/web/source/routes/page.tsx",
      "#app/routes/home/_components/card",
      "deeper",
    ],
    [
      "apps/web/source/routes/about/page.tsx",
      "#app/routes/home/_components/card",
      "deeper",
    ],
    ["apps/web/source/lib/utils.ts", "#app/routes/_components/card", "outside"],
  ].flatMap(([filename, source, messageId]) =>
    [`import "${source}";`, `type Props = import("${source}").Props;`].map(
      (statement) => ({
        code: statement,
        filename: at(filename!),
        errors: [{ messageId: messageId! }],
      }),
    ),
  ),
});

custom.run(
  "configured framestack routes",
  rules["no-convention-imports"] as never,
  {
    valid: [
      `import "#app/routes/_components/page";`,
      `import "#app/routes/home/form";`,
      `import "#app/lib/page";`,
    ].map((source) => ({
      code: source,
      filename: at("apps/web/source/routes/page.tsx"),
    })),
    invalid: [
      `import "#app/routes/home/page";`,
      `export * from "#app/routes/layout";`,
      `type Props = import("#app/routes/home/page").Props;`,
    ].map((source) => ({
      code: source,
      filename: at("apps/web/source/routes/page.tsx"),
      errors: [{ message: /or apps\/web\/source\/lib\.$/ }],
    })),
  },
);

custom.run("configured source with default naming", rules.filenames as never, {
  valid: [
    "apps/web/source/routes/home/page.tsx",
    "apps/web/source/models/auth_user.ts",
  ].map((filename) => ({ code, filename: at(filename) })),
  invalid: [
    "apps/web/source/lib/account_card.ts",
    "apps/web/source/routes/_layout.tsx",
    "apps/web/source/routes/[id].tsx",
  ].map((filename) => ({
    code,
    filename: at(filename),
    errors: [{ messageId: "file" }],
  })),
});

it("settings apply only to the files of their config block", () => {
  const config: Linter.Config[] = [
    {
      files: ["**/*.tsx"],
      plugins: { framestack: plugin },
      rules: {
        "framestack/filenames": "error",
        "framestack/absolute-imports": "error",
      },
    },
    { files: ["apps/mobile/**"], settings: { framestack: settings } },
  ];
  const lint = (path: string) =>
    new Linter()
      .verify(`import "../lib/db";`, config, at(path))
      .map((error) => error.message);

  assert.deepEqual(lint("apps/mobile/app/_layout.tsx"), [
    "Import '../lib/db' through @/ instead of ../.",
  ]);
  assert.deepEqual(lint("src/app/_layout.tsx").sort(), [
    "File '_layout.tsx' must be one lowercase word, e.g. 'button.tsx'.",
    "Import '../lib/db' through ~/ instead of ../.",
  ]);
});

it("invalid settings name the setting and its choices", () => {
  const lint = (framestack: object) =>
    new Linter().verify(
      code,
      {
        plugins: { framestack: plugin },
        rules: { "framestack/filenames": "error" },
        settings: { framestack },
      },
      at("src/index.js"),
    );

  assert.throws(
    () => lint({ filenames: "kebab-case" }),
    /settings\.framestack\.filenames must be single-word or snake_case, not "kebab-case"/,
  );
  assert.throws(
    () => lint({ router: "Mobile" }),
    /settings\.framestack\.router must be framestack or mobile, not "Mobile"/,
  );
  assert.throws(
    () => lint({ alias: "@" }),
    /settings\.framestack\.alias must end with "\/", not "@"/,
  );
});
