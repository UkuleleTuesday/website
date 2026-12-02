// Stylelint keeps site.css on the design tokens (design/ukulele-tuesday.tokens.json,
// generated into static/css/tokens.css). See README.md, Design System.
import { createRequire } from 'node:module';
import { join } from 'node:path';

// Stylelint looks for plugins and syntaxes only beside this file or in the working
// directory. The pre-commit hook installs them in its own environment instead
// (CI runs it before pnpm install), so load them from there when it's set.
const hookEnv = process.env.NODE_VIRTUAL_ENV;
const load = hookEnv ? createRequire(join(hookEnv, 'lib', 'node_modules', '_')).resolve : (name) => name;

export default {
  // Warn until site.css and the templates are clean (#255), then delete this line
  // so the hook fails again.
  defaultSeverity: 'warning',
  plugins: [load('stylelint-declaration-strict-value'), load('stylelint-value-no-unknown-custom-properties')],
  ignoreFiles: ['static/css/tokens.css', 'public/**', 'node_modules/**'],
  // The templates' <style> blocks and style="" attributes follow the same rules.
  overrides: [{ files: ['**/*.html'], customSyntax: load('postcss-html') }],
  rules: {
    // Colours come from tokens: no hex, named colours or colour functions.
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'],

    // Colour, type, spacing, radius and shadow declarations use a token variable.
    'scale-unlimited/declaration-strict-value': [
      [
        '/color$/', 'fill', 'stroke',
        'font-size', 'font-weight', 'font-family', 'line-height', 'letter-spacing',
        '/^margin/', '/^padding/', 'gap', 'row-gap', 'column-gap',
        'border-radius', 'box-shadow',
      ],
      {
        ignoreValues: {
          '': ['0', 'auto', 'inherit', 'initial', 'unset', 'none', 'transparent', 'currentColor', 'normal'],
          // Layout, not the spacing scale: full-bleed and centring tricks.
          '/^margin/': ['0', 'auto', 'inherit', '/^-?\\d+(\\.\\d+)?(vw|%)$/'],
          'border-radius': ['0', 'inherit', '50%'],
          'line-height': ['0', 'inherit', 'normal', '1'],
        },
        expandShorthand: true,
      },
    ],

    // Every var(--…) names a variable tokens.css or site.css defines.
    // An error already: there are none, and a misspelt variable silently drops the declaration.
    'csstools/value-no-unknown-custom-properties': [true, { importFrom: ['static/css/tokens.css'], severity: 'error' }],
  },
};
