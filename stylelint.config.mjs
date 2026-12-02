// Stylelint keeps site.css on the design tokens (design/ukulele-tuesday.tokens.json,
// generated into static/css/tokens.css). See README.md, Design System.
export default {
  plugins: [
    'stylelint-declaration-strict-value',
    'stylelint-value-no-unknown-custom-properties',
  ],
  ignoreFiles: ['static/css/tokens.css', 'public/**', 'node_modules/**'],
  // The templates' <style> blocks and style="" attributes follow the same rules.
  overrides: [{ files: ['**/*.html'], customSyntax: 'postcss-html' }],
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
    'csstools/value-no-unknown-custom-properties': [true, { importFrom: ['static/css/tokens.css'] }],
  },
};
