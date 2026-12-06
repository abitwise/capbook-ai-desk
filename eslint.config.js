// ESLint flat config. Determinism and boundary rules follow ADR-0002 section 2.
// Flat config REPLACES a rule's options when a later block sets the same rule,
// so each src/core tier is built from the shared arrays below, never from scratch.
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

const nodeAndBare = (names) => names.flatMap((name) => [`node:${name}`, name]);
const banModules = (names, why) =>
  nodeAndBare(names).map((name) => ({ name, message: why }));

// Tier (a): all of src/core.
const coreGlobals = [
  { name: "Intl", message: "Locale-dependent; banned in src/core (ADR-0002)." },
  { name: "fetch", message: "No network in src/core (ADR-0002, NFR-08)." },
  ...["globalThis", "global"].map((name) => ({
    name,
    message:
      "No access to the global object in src/core; values are passed in (ADR-0002, NFR-08).",
  })),
  ...["require", "module"].map((name) => ({
    name,
    message:
      "No module loaders in src/core; they reach a network module (ADR-0002 rule 2, gf-arch14, NFR-08).",
  })),
  {
    name: "performance",
    message: "Clock read; pass the time in (ADR-0002 rule 1, gf-arch14).",
  },
  {
    name: "Temporal",
    message:
      "Temporal.Now reads the clock; pass the time in (ADR-0002 rule 1, gf-arch13).",
  },
  {
    name: "WebSocket",
    message: "No network in src/core (ADR-0002 rule 2, gf-arch26, NFR-08).",
  },
  {
    name: "navigator",
    message:
      "Reads the locale and the host; pass values in (ADR-0002 rule 2, gf-arch26, NFR-01).",
  },
  {
    name: "crypto",
    message:
      "Web Crypto global; hash with createHash from node:crypto (ADR-0002 rule 2, gf-arch26).",
  },
  ...[
    ["File", "File.lastModified reads the clock"],
    ["Event", "Event.timeStamp reads the clock"],
    ["URL", "URL.createObjectURL makes a random value"],
  ].map(([name, why]) => ({
    name,
    message: `${why}; banned in src/core (ADR-0002 rule 1, gf-arch40).`,
  })),
];
// The only host globals src/core may name (ADR-0002 rule 2, gf-arch40), declared for
// no-undef. Refused unless listed; a new name needs an ADR-0002 amendment line.
const coreHostGlobals = {
  Buffer: "readonly",
  TextEncoder: "readonly",
  TextDecoder: "readonly",
  process: "readonly",
};
const coreProperties = [
  ...[
    ["Date", "now"],
    ["performance", "now"],
    ["Math", "random"],
    ["crypto", "randomUUID"],
    ["crypto", "randomBytes"],
    ["crypto", "randomInt"],
    ["process", "env"],
    ["process", "argv"],
    ["process", "cwd"],
  ].map(([object, property]) => ({
    object,
    property,
    message:
      "Clock, randomness, env, argv and cwd are read only in src/cli and passed in (ADR-0002).",
  })),
  ...[
    "localeCompare",
    "toLocaleString",
    "toLocaleDateString",
    "toLocaleTimeString",
    "toLocaleLowerCase",
    "toLocaleUpperCase",
  ].map((property) => ({
    property,
    message:
      "Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002).",
  })),
  ...[
    ["process", "getBuiltinModule"],
    ["process", "binding"],
    ["process", "dlopen"],
    ["process", "hrtime"],
    ["process", "uptime"],
    ["crypto", "getRandomValues"],
  ].map(([object, property]) => ({
    object,
    property,
    message:
      "Module routes, raw bindings, clock and randomness reads are banned in src/core (ADR-0002 rule 2, gf-arch14).",
  })), // Both Atomics calls take a timeout, so they are timers (G7).
  ...["wait", "waitAsync"].map((property) => ({
    object: "Atomics",
    property,
    message:
      "Atomics.wait and Atomics.waitAsync are timers; no timers in src/core (ADR-0002 rule 1, gf-arch46).",
  })),
  // Local-time Date methods read the host time zone; the getUTC/setUTC twins do not.
  ...[
    "getFullYear",
    "getYear",
    "getMonth",
    "getDate",
    "getDay",
    "getHours",
    "getMinutes",
    "getSeconds",
    "getTimezoneOffset",
    "setFullYear",
    "setYear",
    "setMonth",
    "setDate",
    "setHours",
    "setMinutes",
    "setSeconds",
    "toDateString",
    "toTimeString",
  ].map((property) => ({
    property,
    message:
      "Host time zone; use the getUTC or setUTC methods, Date.UTC or toISOString (ADR-0002 rule 1, gf-arch68, NFR-01).",
  })),
];
const coreSyntax = [
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: "new Date() reads the clock; pass the as-of date in (ADR-0002).",
  },
  {
    selector: "CallExpression[callee.name='Date']",
    message: "Date() reads the clock; pass the as-of date in (ADR-0002).",
  },
  {
    selector: "ImportExpression",
    message:
      "No dynamic import() in src/core; it reaches any module (ADR-0002 rule 2, gf-arch14, NFR-08).",
  },
  // An ambient declaration binds a name and emits no code, so no-undef and every
  // no-restricted-globals entry stop firing while the run time reads the host global.
  // Overload signatures, class `declare x` fields, interfaces and enums are not matched.
  {
    selector:
      ":matches(VariableDeclaration, TSDeclareFunction, ClassDeclaration, TSEnumDeclaration, TSModuleDeclaration)[declare=true]",
    message:
      "No ambient declarations in src/core; a declared name hides the host-global bans (ADR-0002 rule 2, gf-arch46).",
  },
  // Construction only: model/canonical.ts reads WeakRef.prototype for its brand checks.
  {
    selector:
      "NewExpression:matches([callee.name='WeakRef'], [callee.name='FinalizationRegistry'])",
    message:
      "WeakRef and FinalizationRegistry make garbage-collection timing observable (ADR-0002 rule 1, gf-arch46).",
  },
  {
    selector:
      ":matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name=/^(WeakRef|FinalizationRegistry)$/]",
    message:
      "A WeakRef or FinalizationRegistry subclass makes garbage-collection timing observable (ADR-0002 rule 1, gf-arch60).",
  },
  {
    selector: "MetaProperty[meta.name='import']",
    message:
      "import.meta reads the install location; the book root is passed in (ADR-0002 rule 1, gf-arch46).",
  },
  // An import-equals alias binds a host global past the no-restricted-globals bans.
  {
    selector:
      "TSImportEqualsDeclaration[moduleReference.type!='TSExternalModuleReference']",
    message:
      "No import-equals alias in src/core; it binds a host global past the global bans (ADR-0002 rule 2, gf-arch60, NFR-08).",
  },
  // A type wrapper moves the identifier one node down, past the name-keyed bans.
  {
    selector:
      ":matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion, TSInstantiationExpression)[expression.type='Identifier'][expression.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/]",
    message:
      "No type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry in src/core; it hides the clock, randomness, timer and GC bans (ADR-0002 rule 1, gf-arch62, NFR-01).",
  },
  // .call, .apply, .bind and a Date subclass keep the name out of callee position.
  {
    selector:
      "MemberExpression[object.type='Identifier'][object.name=/^(Date|WeakRef|FinalizationRegistry)$/]:matches([computed=false][property.name=/^(call|apply|bind)$/], [computed=true][property.value=/^(call|apply|bind)$/], [computed=true][property.quasis.length=1][property.quasis.0.value.cooked=/^(call|apply|bind)$/])",
    message:
      "No call, apply or bind on Date, WeakRef or FinalizationRegistry in src/core; it hides the Date() and construction bans (ADR-0002 rule 1, gf-arch63, NFR-01).",
  },
  {
    selector:
      ":matches(ClassDeclaration, ClassExpression)[superClass.type='Identifier'][superClass.name='Date']",
    message:
      "No Date subclass in src/core; its constructor reads the clock under another name (ADR-0002 rule 1, gf-arch63, NFR-01).",
  },
  // A type wrapper on a literal key hides it from the key-reading bans.
  {
    selector:
      "MemberExpression[computed=true][property.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]:matches([object.type='Identifier'][object.name=/^(Date|Math|Atomics|WeakRef|FinalizationRegistry)$/], :has(:matches(TSAsExpression, TSSatisfiesExpression, TSTypeAssertion, TSNonNullExpression):matches([expression.value=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString|toLocaleLowerCase|toLocaleUpperCase)$/], [expression.quasis.length=1][expression.quasis.0.value.cooked=/^(localeCompare|toLocaleString|toLocaleDateString|toLocaleTimeString|toLocaleLowerCase|toLocaleUpperCase)$/])))",
    message:
      "No type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, and no type-wrapped locale method key, in src/core; it hides the clock, randomness, timer, call and locale bans (ADR-0002 rule 1, gf-arch66, NFR-01).",
  },
  // The same wrapper on a destructuring key hides it from no-restricted-properties.
  {
    selector:
      "ObjectPattern > Property[computed=true][key.type=/^(TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSNonNullExpression)$/]",
    message:
      "No type-wrapped key in a destructuring pattern in src/core; it hides the clock, randomness, timer and locale bans (ADR-0002 rule 1, gf-arch68, NFR-01).",
  },
  {
    selector:
      "NewExpression[callee.type='Identifier'][callee.name='Date']:matches([arguments.length>1], [arguments.0.type='SpreadElement'])",
    message:
      "new Date with date parts reads the host time zone; use new Date(Date.UTC(...)) (ADR-0002 rule 1, gf-arch68, NFR-01).",
  },
];

// Tier (a) only: the process properties are an allow-list, `kill` only. Not in coreSyntax,
// because tiers (b) and (c) ban the process global and would report each form twice; their
// blocks replace no-restricted-syntax, so they do not inherit this list.
const processSyntax = [
  {
    selector:
      "MemberExpression[object.type='Identifier'][object.name='process']:not([computed=false][property.name='kill'])",
    message:
      "Only process.kill is allowed in src/core; other process members read the host (ADR-0002 rule 2, gf-arch46).",
  },
  {
    selector:
      ":matches(VariableDeclarator[init.type='Identifier'][init.name='process'] > ObjectPattern.id, AssignmentExpression[right.type='Identifier'][right.name='process'] > ObjectPattern.left, AssignmentPattern[right.type='Identifier'][right.name='process'] > ObjectPattern.left)",
    message:
      "No destructuring of process in src/core; only process.kill is allowed (ADR-0002 rule 2, gf-arch46).",
  },
  // A type wrapper hides the identifier from the member selectors above.
  {
    selector:
      ":matches(TSAsExpression, TSSatisfiesExpression, TSNonNullExpression, TSTypeAssertion)[expression.type='Identifier'][expression.name='process']",
    message:
      "No type-wrapped process in src/core; only process.kill is allowed (ADR-0002 rule 2, gf-arch60).",
  },
  {
    selector:
      "ImportDeclaration[source.value=/^(node:)?process$/] > :matches(ImportDefaultSpecifier, ImportSpecifier[imported.name='default'], ImportSpecifier[imported.value='default'])[local.name!='process']",
    message:
      "Import the node:process default only as process in src/core (ADR-0002 rule 2, gf-arch60).",
  },
  {
    selector:
      "ExportNamedDeclaration[source.value=/^(node:)?process$/] > ExportSpecifier:matches([local.name='default'], [local.value='default'])",
    message:
      "No re-export of the node:process default from src/core (ADR-0002 rule 2, gf-arch60).",
  },
];
const coreImportsBase = [
  ...banModules(
    ["os", "http", "https", "net", "dns", "tls", "dgram"],
    "No OS or network modules in src/core (ADR-0002, NFR-08).",
  ),
  ...banModules(
    ["module", "http2", "inspector", "vm", "worker_threads"],
    "No module loaders, network, inspector or run-time code modules in src/core (ADR-0002 rule 2, gf-arch14, NFR-08).",
  ),
  // Exact specifiers: node:util/types stays allowed for the rule 4 brand checks.
  ...banModules(
    ["util"],
    "Only node:util/types is allowed in src/core (ADR-0002 rule 2, gf-arch16).",
  ),
  ...banModules(
    ["perf_hooks"],
    "Clock read; pass the time in (ADR-0002 rule 2, gf-arch26).",
  ),
  // An allow-list, not a ban-list: a name Node adds later stays refused.
  ...nodeAndBare(["crypto"]).map((name) => ({
    name,
    allowImportNames: ["createHash"],
    message:
      "src/core imports only createHash from node:crypto; randomness is produced in src/cli (ADR-0002 rule 2, gf-arch26).",
  })),
];
const processNamedImports = nodeAndBare(["process"]).map((name) => ({
  name,
  allowImportNames: ["default"],
  message:
    "src/core imports only the default export of node:process (ADR-0002 rule 2, gf-arch26).",
}));

// Tier (b): src/core/{model,context,artifacts} receive data, not paths.
const dataOnlyImports = [
  ...coreImportsBase,
  ...banModules(
    ["fs", "fs/promises", "child_process", "process"],
    "Only src/core/book touches disk, git and the process (ADR-0002).",
  ),
];

// Tiers (b) and (c) also ban the process global, as they ban node:process (gf-arch14).
// The list holds all of coreGlobals because flat config replaces a rule's options.
const dataOnlyGlobals = [
  ...coreGlobals,
  {
    name: "process",
    message:
      "src/core/{model,context,artifacts} receive data, not the process (ADR-0002 rule 2, gf-arch14).",
  },
];

// Tier (c): src/core/model bans Math functions whose results the spec does not fix.
const modelProperties = [
  ...coreProperties,
  ...[
    "exp",
    "expm1",
    "log",
    "log1p",
    "log2",
    "log10",
    "pow",
    "sqrt",
    "cbrt",
    "hypot",
  ]
    .concat([
      "sin",
      "cos",
      "tan",
      "asin",
      "acos",
      "atan",
      "atan2",
      "sinh",
      "cosh",
      "tanh",
      "asinh",
      "acosh",
      "atanh",
    ])
    .map((property) => ({
      object: "Math",
      property,
      message:
        "Result not fixed by the spec; use + - * / and abs/min/max/floor/ceil/round/trunc/sign (ADR-0002).",
    })),
];

// Tier (c) also bans `**` and `**=`: on numbers it is Number::exponentiate, which the
// spec calls implementation-approximated, like Math.pow (ADR-0002 rule 2, gf-arch6/7).
// No file exception yet: CAP-020 adds one for src/core/model/decimal.ts with that file.
const modelSyntax = [
  ...coreSyntax,
  ...[
    "BinaryExpression[operator='**']",
    "AssignmentExpression[operator='**=']",
  ].map((selector) => ({
    selector,
    message:
      "** on numbers is not fixed by the spec; use * or a lookup (ADR-0002).",
  })),
];

const tier = ({
  files,
  imports,
  globals = coreGlobals,
  properties = coreProperties,
  syntax = coreSyntax,
}) => ({
  files,
  rules: {
    "no-restricted-globals": ["error", ...globals],
    "no-restricted-properties": ["error", ...properties],
    "no-restricted-syntax": ["error", ...syntax],
    "no-restricted-imports": ["error", { paths: imports }],
  },
});

export default defineConfig(
  // tools/grugops is installed by the grugops kit, not part of capdesk; any other
  // script under tools/ is capdesk code and is linted (ADR-0002 rule 2, gf-arch6).
  {
    ignores: [
      "dist/",
      "coverage/",
      "test/fixtures/",
      "tools/grugops/",
      ".claude/",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,mts,cts}"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      // Listed by hand: the `globals` package is not in the ADR-0001 dev list.
      globals: { process: "readonly", console: "readonly", URL: "readonly" },
    },
  },
  // src/core is TypeScript only (ADR-0001 language, ADR-0002 rule 2): the tier
  // blocks below match TS extensions, so any JS file in src/core is an error here.
  {
    files: ["src/core/**/*.{js,mjs,cjs}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2).",
        },
      ],
    },
  },
  // No inline lint config in src/core (ADR-0002 rule 2, gf-arch15): a directive
  // there has no effect. Rule 2 exceptions live in this file (for example the
  // CAP-020 decimal.ts exception). src/cli keeps inline config.
  { files: ["src/core/**"], linterOptions: { noInlineConfig: true } },
  tier({
    files: ["src/core/**/*.{ts,mts,cts}"],
    imports: [...coreImportsBase, ...processNamedImports],
    syntax: [...coreSyntax, ...processSyntax],
  }),
  // Host-global allow-list (ADR-0002 rule 2, gf-arch40): tseslint turns no-undef off for
  // TypeScript, so it is turned on again for src/core only. tsconfig has no DOM lib, so
  // host globals come only from @types/node, which the scope analyser does not read: a
  // name not listed here is refused. A new name needs an ADR-0002 amendment line. The
  // process ban in tiers (b) and (c) stays (gf-arch14); this only declares the name.
  {
    files: ["src/core/**/*.{ts,mts,cts}"],
    languageOptions: { globals: coreHostGlobals },
    rules: { "no-undef": "error" },
  },
  // The contract modules (ADR-0007) are imported by every data-only file: tier (b) too (gf-arch46).
  tier({
    files: [
      "src/core/{context,artifacts}/**/*.{ts,mts,cts}",
      "src/core/codes.ts",
      "src/core/result.ts",
    ],
    imports: dataOnlyImports,
    globals: dataOnlyGlobals,
  }),
  tier({
    files: ["src/core/model/**/*.{ts,mts,cts}"],
    imports: dataOnlyImports,
    globals: dataOnlyGlobals,
    properties: modelProperties,
    syntax: modelSyntax,
  }),
  // eval and new Function are banned in all of src, src/cli included (ADR-0002 rule 2,
  // gf-arch14, L4; ASVS V1.3.2).
  { files: ["src/**"], rules: { "no-eval": "error", "no-new-func": "error" } },
);
