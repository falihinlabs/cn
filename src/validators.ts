/** Value checks the class table refers to by name. Every pattern runs in linear time, so long input cannot stall a page. */
type Check = (value: string) => boolean;

const ARBITRARY = /^\[(?:(\w[\w-]*):)?(.+)\]$/i;
const VARIABLE = /^\((?:(\w[\w-]*):)?(.+)\)$/i;
const FRACTION = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/;
const TSHIRT = /^(?:\d+(?:\.\d+)?)?(?:xs|sm|md|lg|xl)$/;
const LENGTH = /\d(?:%|px|r?em|[sdl]?v(?:[hwib]|min|max)|pt|pc|in|cm|mm|Q|cap|ch|ex|r?lh|cq(?:w|h|i|b|min|max))/;
const FONT_LENGTH = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?(?:r?ic|r(?:cap|ch|ex))$/;
const SPACING = /^--spacing\(.+\)/;
const MATH = /\b(?:calc|min|max|clamp)\(/;
const COLOR = /^(?:rgba?|hsla?|hwb|(?:ok)?(?:lab|lch)|color-mix|color|light-dark|contrast-color|device-cmyk|--alpha)\(.+\)$/i;
const MASK_POSITION = /^(?:_*[+-]?(?:\d|\.\d)|[\w-]+\(|_*(?:inherit|initial|revert(?:-layer)?|unset)_*$)/i;
const OFFSET = "-?(?:(?:\\d+(?:\\.\\d+)?|\\.\\d+)[a-z]+|0)";
const SHADOW = new RegExp(`^(?:inset_)?${OFFSET}_${OFFSET}`);
const IMAGE = /^(?:url|image|image-set|cross-fade|element|(?:repeating-)?(?:linear|radial|conic)-gradient)\(.+\)$/;
const CONTAINER = /^@container(?:-size|-normal)?\/./;

const isNumber: Check = (value) => value !== "" && !Number.isNaN(Number(value));
const hasMath: Check = (value) => {
  const start = MATH.exec(value);
  return start !== null && value.lastIndexOf(")") > start.index + start[0].length;
};
const isLength: Check = (value) => (value === "0" || LENGTH.test(value) || FONT_LENGTH.test(value) || SPACING.test(value) || hasMath(value)) && !COLOR.test(value);

type Labels = { includes: (label: string) => boolean };
/** `[value]` or `[label:value]`: the label decides when there is one, otherwise the value. */
const arbitrary = (labels: Labels, check: Check): Check => (value) => {
  const found = ARBITRARY.exec(value);
  return found !== null && (found[1] ? labels.includes(found[1]) : check(found[2]!));
};
/** `(--name)` or `(label:--name)`. */
const variable = (labels: Labels, unlabelled = false): Check => (value) => {
  const found = VARIABLE.exec(value);
  return found !== null && (found[1] ? labels.includes(found[1]) : unlabelled);
};

const POSITION = ["position", "percentage"];
const IMAGES = ["image", "url"];
const SIZE = ["length", "size", "bg-size"];
const WEIGHT = ["number", "weight"];
/** Mask stops are positions unless they are labelled as a color. */
const NOT_COLOR: Labels = { includes: (label) => label !== "color" };
const always: Check = () => true;
const never: Check = () => false;

export const validators = {
  isAny: always,
  isAnyNonArbitrary: (value) => !ARBITRARY.test(value) && !VARIABLE.test(value),
  isNamedContainerQuery: (value) => CONTAINER.test(value),
  isArbitraryFamilyName: arbitrary(["family-name"], never),
  isArbitraryImage: arbitrary(IMAGES, (value) => IMAGE.test(value)),
  isArbitraryLength: arbitrary(["length"], isLength),
  isArbitraryMaskPosition: arbitrary(NOT_COLOR, (value) => MASK_POSITION.test(value) && !COLOR.test(value)),
  isArbitraryNumber: arbitrary(["number"], isNumber),
  isArbitraryPosition: arbitrary(POSITION, never),
  isArbitraryShadow: arbitrary(["shadow"], (value) => SHADOW.test(value)),
  isArbitrarySize: arbitrary(SIZE, never),
  isArbitraryValue: (value) => ARBITRARY.test(value),
  isArbitraryVariable: (value) => VARIABLE.test(value),
  isArbitraryVariableFamilyName: variable(["family-name"]),
  isArbitraryVariableImage: variable(IMAGES),
  isArbitraryVariableLength: variable(["length"]),
  isArbitraryVariableMaskPosition: variable(NOT_COLOR, true),
  isArbitraryVariablePosition: variable(POSITION),
  isArbitraryVariableShadow: variable(["shadow"], true),
  isArbitraryVariableSize: variable(SIZE),
  isArbitraryVariableWeight: variable(WEIGHT, true),
  isArbitraryWeight: arbitrary(WEIGHT, always),
  isFraction: (value) => FRACTION.test(value),
  isInteger: (value) => value !== "" && Number.isInteger(Number(value)),
  isNumber,
  isPercent: (value) => value.endsWith("%") && isNumber(value.slice(0, -1)),
  isTshirtSize: (value) => TSHIRT.test(value),
} satisfies Record<string, Check>;

export type ValidatorName = keyof typeof validators;
