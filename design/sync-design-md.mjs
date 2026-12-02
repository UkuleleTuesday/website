// Checks design/ukulele-tuesday.tokens.json (W3C Design Tokens Format Module
// 2025.10) and writes the YAML front matter of DESIGN.md from it, so the two
// can't drift apart. The tokens file is the source; never edit the front matter.
//
//   node design/sync-design-md.mjs          rewrite DESIGN.md's front matter
//   node design/sync-design-md.mjs --check  exit 1 if it is out of date or a token is invalid
//
// The front matter follows the DESIGN.md format (version "alpha"): colors,
// typography, rounded, spacing, motion and components. Tokens the format has no
// group for (shadows, borders, sizes, breakpoints) stay in the tokens file, and
// DESIGN.md's prose names them by path.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_PATH = join(root, 'design', 'ukulele-tuesday.tokens.json');
const DESIGN_PATH = join(root, 'DESIGN.md');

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
function resolve(value, seen = []) {
  if (typeof value !== 'string') return value;
  const match = value.match(REF);
  if (!match) return value;
  const path = match[1];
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

// --- Convert to DESIGN.md values ------------------------------------------------

const px = (dim) => `${dim.value}${dim.unit}`;
const ms = (duration) => `${duration.unit === 's' ? duration.value * 1000 : duration.value}ms`;

function cssColor(value) {
  const [r, g, b] = value.components.map((c) => Math.round(c * 255));
  return value.alpha === undefined || value.alpha === 1 ? value.hex : `rgba(${r}, ${g}, ${b}, ${value.alpha})`;
}

function typography(value) {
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

/** Children of a token group, as [name, token] pairs, in file order. */
const children = (group) => Object.entries(group).filter(([key]) => !key.startsWith('$'));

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
  const match = typeof token.$value === 'string' && token.$value.match(REF);
  const group = match && match[1].split('.')[0];
  if (group in GROUP_NAMES) return `{${GROUP_NAMES[group]}${match[1].slice(group.length)}}`;
  const value = resolve(token.$value);
  return token.$type === 'color' ? cssColor(value) : px(value);
}

const design = {
  version: 'alpha',
  name: 'Ukulele Tuesday',
  description: 'Ukulele Tuesday website: a warm, photo-led community site in brand green and maroon, with a script H1 and pill buttons.',
  colors: nested(tokens.color, 'color', cssColor),
  typography: Object.fromEntries(children(tokens.typography).map(([name, t]) => [name, typography(t.$value)])),
  rounded: nested(tokens.radius, 'radius', px),
  spacing: nested(tokens.space, 'space', px),
  motion: Object.fromEntries(
    children(tokens.transition).map(([name, t]) => [
      name,
      { duration: ms(t.$value.duration), timingFunction: `cubic-bezier(${t.$value.timingFunction.join(', ')})` },
    ]),
  ),
  components: Object.fromEntries(
    children(tokens.component).map(([name, group]) => [
      name,
      Object.fromEntries(children(group).map(([prop, t]) => [prop, componentValue(t)])),
    ]),
  ),
};

// --- Write YAML -----------------------------------------------------------------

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
  '# Generated from design/ukulele-tuesday.tokens.json by design/sync-design-md.mjs.',
  '# Edit the tokens file, then run: node design/sync-design-md.mjs',
  yaml(design),
  '---',
].join('\n');

const current = readFileSync(DESIGN_PATH, 'utf8');
const match = current.match(/^---\n(?:[\s\S]*?\n)?---(?=\n)/);
if (!match) {
  console.error('DESIGN.md must start with a front matter block between two --- lines.');
  process.exit(1);
}
const updated = frontMatter + current.slice(match[0].length);

if (process.argv.includes('--check')) {
  if (updated !== current) {
    console.error('DESIGN.md front matter is out of date: run node design/sync-design-md.mjs');
    process.exit(1);
  }
  console.log('DESIGN.md front matter matches design/ukulele-tuesday.tokens.json.');
} else if (updated !== current) {
  writeFileSync(DESIGN_PATH, updated);
  console.log('Updated DESIGN.md front matter.');
} else {
  console.log('DESIGN.md front matter already up to date.');
}
