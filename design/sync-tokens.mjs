// Checks design/ukulele-tuesday.tokens.json (W3C Design Tokens Format Module
// 2025.10) and writes the two files generated from it, so they can't drift
// apart. The tokens file is the source; never edit the generated files.
//
//   node design/sync-tokens.mjs          rewrite the generated files
//   node design/sync-tokens.mjs --check  exit 1 if one is out of date, or a token is invalid or unused
//
// It writes:
//
// - DESIGN.md's YAML front matter, in the DESIGN.md format (version "alpha"):
//   colors, typography, rounded, spacing, motion and components. Tokens the
//   format has no group for (shadows, borders, sizes, breakpoints) stay in the
//   tokens file, and DESIGN.md's prose names them by path.
// - static/css/tokens.css: every token as a CSS variable named after its path
//   (color.brand.green → --color-brand-green), for site.css to use. Breakpoints
//   are left out (variables don't work in @media queries) and so are component
//   tokens (they only alias the others).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_PATH = join(root, 'design', 'ukulele-tuesday.tokens.json');
const DESIGN_PATH = join(root, 'DESIGN.md');
const CSS_PATH = join(root, 'static', 'css', 'tokens.css');
const COMMAND = 'node design/sync-tokens.mjs';

const tokens = JSON.parse(readFileSync(TOKENS_PATH, 'utf8'));
const errors = [];

// --- Read and check the tokens ------------------------------------------------

const isToken = (node) => node && typeof node === 'object' && '$value' in node;

/** Every token by dot path, with the $type it has or inherits from its groups. */
const flat = new Map();
function walk(node, path, inheritedType) {
  const type = node.$type ?? inheritedType;
  if (isToken(node)) {
    if (!type) errors.push(`${path}: no $type on the token or its groups`);
    flat.set(path, { ...node, $type: type });
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) continue;
    if (/[{}.]/.test(key)) errors.push(`${path}.${key}: names can't contain {, } or .`);
    walk(child, path ? `${path}.${key}` : key, type);
  }
}
walk(tokens, '', undefined);

const REF = /^\{([^{}]+)\}$/;
const refPath = (value) => (typeof value === 'string' ? value.match(REF)?.[1] : undefined);

function resolve(value, seen = []) {
  const path = refPath(value);
  if (!path) return value;
  if (seen.includes(path)) {
    errors.push(`circular reference: ${[...seen, path].join(' → ')}`);
    return undefined;
  }
  const target = flat.get(path);
  if (!target) {
    errors.push(`${seen.at(-1) ?? '?'}: {${path}} is not a token`);
    return undefined;
  }
  return resolve(target.$value, [...seen, path]);
}

function checkColor(path, value) {
  if (value?.colorSpace !== 'srgb' || value.components?.length !== 3) {
    errors.push(`${path}: colours must be srgb with three components`);
    return;
  }
  const hex = '#' + value.components.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
  if (value.hex !== hex) errors.push(`${path}: hex ${value.hex} doesn't match its components (${hex})`);
}

for (const [path, token] of flat) {
  const value = resolve(token.$value, [path]);
  if (value === undefined) continue;
  if (token.$type === 'color' && typeof token.$value === 'object') checkColor(path, value);
  if (token.$type === 'dimension' && !(typeof value?.value === 'number' && ['px', 'rem'].includes(value.unit))) {
    errors.push(`${path}: dimensions are {"value": number, "unit": "px" | "rem"}`);
  }
}

if (errors.length) {
  console.error(`design/ukulele-tuesday.tokens.json has ${errors.length} invalid token(s):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

// --- Shared conversions -------------------------------------------------------

const px = (dim) => `${dim.value}${dim.unit}`;
const ms = (duration) => `${duration.unit === 's' ? duration.value * 1000 : duration.value}ms`;
const cubicBezier = (points) => `cubic-bezier(${points.join(', ')})`;

function cssColor(value) {
  const [r, g, b] = value.components.map((c) => Math.round(c * 255));
  return value.alpha === undefined || value.alpha === 1 ? value.hex : `rgba(${r}, ${g}, ${b}, ${value.alpha})`;
}

/** Children of a token group, as [name, node] pairs, in file order. */
const children = (group) => Object.entries(group).filter(([key]) => !key.startsWith('$'));

// --- DESIGN.md front matter -----------------------------------------------------

function designTypography(value) {
  const family = resolve(value.fontFamily);
  const size = resolve(value.fontSize);
  const letterSpacing = resolve(value.letterSpacing);
  const style = {
    fontFamily: Array.isArray(family) ? family[0] : family,
    fontSize: px(size),
    fontWeight: resolve(value.fontWeight),
    lineHeight: `${Math.round(resolve(value.lineHeight) * size.value)}${size.unit}`,
  };
  if (letterSpacing && letterSpacing.value !== 0) style.letterSpacing = px(letterSpacing);
  return style;
}

function nested(group, path, convert) {
  const out = {};
  for (const [name, node] of children(group)) {
    const childPath = `${path}.${name}`;
    out[name] = isToken(node) ? convert(resolve(node.$value, [childPath])) : nested(node, childPath, convert);
  }
  return out;
}

// Tokens files and DESIGN.md name the same groups differently.
const GROUP_NAMES = { color: 'colors', typography: 'typography', radius: 'rounded', space: 'spacing' };
function componentValue(token) {
  const path = refPath(token.$value);
  const group = path?.split('.')[0];
  if (group in GROUP_NAMES) return `{${GROUP_NAMES[group]}${path.slice(group.length)}}`;
  const value = resolve(token.$value);
  return token.$type === 'color' ? cssColor(value) : px(value);
}

const design = {
  version: 'alpha',
  name: 'Ukulele Tuesday',
  description: 'Ukulele Tuesday website: a warm, photo-led community site in brand green and maroon, with a script H1 and pill buttons.',
  colors: nested(tokens.color, 'color', cssColor),
  typography: Object.fromEntries(children(tokens.typography).map(([name, t]) => [name, designTypography(t.$value)])),
  rounded: nested(tokens.radius, 'radius', px),
  spacing: nested(tokens.space, 'space', px),
  motion: Object.fromEntries(
    children(tokens.transition).map(([name, t]) => [
      name,
      { duration: ms(t.$value.duration), timingFunction: cubicBezier(t.$value.timingFunction) },
    ]),
  ),
  components: Object.fromEntries(
    children(tokens.component).map(([name, group]) => [
      name,
      Object.fromEntries(children(group).map(([prop, t]) => [prop, componentValue(t)])),
    ]),
  ),
};

const yamlScalar = (value) => (typeof value === 'number' ? String(value) : JSON.stringify(value));
const yamlKey = (key) => (/^[A-Za-z][\w-]*$/.test(key) ? key : JSON.stringify(key));
function yaml(object, indent = '') {
  return Object.entries(object)
    .map(([key, value]) =>
      value && typeof value === 'object'
        ? `${indent}${yamlKey(key)}:\n${yaml(value, indent + '  ')}`
        : `${indent}${yamlKey(key)}: ${yamlScalar(value)}`,
    )
    .join('\n');
}

const frontMatter = [
  '---',
  `# Generated from design/ukulele-tuesday.tokens.json by design/sync-tokens.mjs.`,
  `# Edit the tokens file, then run: ${COMMAND}`,
  yaml(design),
  '---',
].join('\n');

const currentDesign = readFileSync(DESIGN_PATH, 'utf8');
const frontMatterMatch = currentDesign.match(/^---\n(?:[\s\S]*?\n)?---(?=\n)/);
if (!frontMatterMatch) {
  console.error('DESIGN.md must start with a front matter block between two --- lines.');
  process.exit(1);
}
const designMd = frontMatter + currentDesign.slice(frontMatterMatch[0].length);

// --- tokens.css -------------------------------------------------------------------

const cssName = (path) => `--${path.replace(/\./g, '-')}`;
const GENERIC_FAMILIES = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];
const fontStack = (families) =>
  [].concat(families).map((f) => (GENERIC_FAMILIES.includes(f) ? f : JSON.stringify(f))).join(', ');

/** A token's CSS value: a var() for an alias, so the CSS keeps the same chain. */
function cssValue(type, value) {
  const path = refPath(value);
  if (path) return `var(${cssName(path)})`;
  switch (type) {
    case 'color':
      return cssColor(value);
    case 'dimension':
      return value.value === 0 ? '0' : px(value);
    case 'fontFamily':
      return fontStack(value);
    case 'fontWeight':
    case 'number':
      return String(value);
    case 'shadow':
      return []
        .concat(value)
        .map((s) => `${[s.offsetX, s.offsetY, s.blur, s.spread].map((d) => cssValue('dimension', d)).join(' ')} ${cssValue('color', s.color)}`)
        .join(', ');
    case 'transition':
      return `${ms(value.duration)} ${cubicBezier(value.timingFunction)}`;
    default:
      throw new Error(`No CSS conversion for $type ${type}`);
  }
}

/**
 * One property of a typography token. The W3C format stores lineHeight as a
 * multiple of fontSize; the CSS sets line heights in px, so give them in px
 * (rounded as DESIGN.md does) rather than as a multiplier that is a fraction
 * of a pixel off.
 */
function typographyValue(value, key, type) {
  if (key !== 'lineHeight') return cssValue(type, value[key]);
  const size = resolve(value.fontSize);
  return `${Math.round(resolve(value.lineHeight) * size.value)}${size.unit}`;
}

/** Typography tokens become one variable per property. */
const TYPOGRAPHY_PROPERTIES = {
  fontFamily: ['font-family', 'fontFamily'],
  fontSize: ['font-size', 'dimension'],
  fontWeight: ['font-weight', 'fontWeight'],
  lineHeight: ['line-height', 'dimension'],
  letterSpacing: ['letter-spacing', 'dimension'],
};

const CSS_SKIPPED_GROUPS = ['breakpoint', 'component'];
const cssBlocks = [];
for (const [group, node] of children(tokens)) {
  if (CSS_SKIPPED_GROUPS.includes(group)) continue;
  const lines = [`  /* ${group} */`];
  for (const [path, token] of flat) {
    if (path.split('.')[0] !== group) continue;
    if (token.$type === 'typography') {
      for (const [key, [property, type]] of Object.entries(TYPOGRAPHY_PROPERTIES)) {
        lines.push(`  ${cssName(path)}-${property}: ${typographyValue(token.$value, key, type)};`);
      }
    } else {
      lines.push(`  ${cssName(path)}: ${cssValue(token.$type, token.$value)};`);
    }
  }
  cssBlocks.push(lines.join('\n'));
}

const tokensCss = `/* Generated from design/ukulele-tuesday.tokens.json by design/sync-tokens.mjs.
   Don't edit this file: change the tokens file, then run ${COMMAND}.
   DESIGN.md says what each token is for. Breakpoints aren't here, because
   variables don't work in @media queries: see breakpoint.* in the tokens file. */

:root {
${cssBlocks.join('\n\n')}
}
`;

// --- Unused tokens ------------------------------------------------------------------

// A token earns its place by being used: by site.css or a template (as its CSS
// variable), or by another token (as an alias). Exempt are the groups tokens.css
// leaves out, and DESIGN.md's colour roles, which the format requires.
const DESIGN_ROLES = ['color.primary', 'color.secondary', 'color.tertiary', 'color.neutral'];
// Unused tokens only warn until the CSS is clean (#255); then set this to true.
const UNUSED_TOKENS_FAIL = false;
const templateFiles = readdirSync(join(root, 'templates'), { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map((file) => join(root, 'templates', file));
const usage = [join(root, 'static', 'css', 'site.css'), ...templateFiles].map((file) => readFileSync(file, 'utf8')).join('\n');
const aliases = [...flat.values()].map((token) => JSON.stringify(token.$value)).join('\n');
const usesVariable = (name) => new RegExp(`${name}(?![\\w-])`).test(usage);
const variablesOf = (path, token) =>
  token.$type === 'typography'
    ? Object.values(TYPOGRAPHY_PROPERTIES).map(([property]) => `${cssName(path)}-${property}`)
    : [cssName(path)];

const unused = [...flat]
  .filter(([path]) => !CSS_SKIPPED_GROUPS.includes(path.split('.')[0]) && !DESIGN_ROLES.includes(path))
  .filter(([path, token]) => !aliases.includes(`{${path}}`) && !variablesOf(path, token).some(usesVariable))
  .map(([path]) => path);

// --- Write or check -----------------------------------------------------------------

const outputs = [
  { label: 'DESIGN.md front matter', path: DESIGN_PATH, content: designMd },
  { label: 'static/css/tokens.css', path: CSS_PATH, content: tokensCss },
];

const read = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
};

const unusedMessage = `${unused.length} token(s) that neither site.css, a template nor another token uses; use them or delete them${UNUSED_TOKENS_FAIL ? '' : ' (a warning for now, an error once #255 is done)'}:\n  ${unused.join('\n  ')}`;

const stale = outputs.filter((output) => read(output.path) !== output.content);
if (process.argv.includes('--check')) {
  if (stale.length) {
    console.error(`${stale.map((o) => o.label).join(' and ')} out of date: run ${COMMAND}`);
    process.exit(1);
  }
  if (unused.length) {
    console.error(unusedMessage);
    if (UNUSED_TOKENS_FAIL) process.exit(1);
  }
  console.log('DESIGN.md front matter and static/css/tokens.css match design/ukulele-tuesday.tokens.json.');
} else {
  for (const output of stale) {
    writeFileSync(output.path, output.content);
    console.log(`Updated ${output.label}.`);
  }
  if (!stale.length) console.log('Generated files already up to date.');
  if (unused.length) console.warn(unusedMessage);
}
