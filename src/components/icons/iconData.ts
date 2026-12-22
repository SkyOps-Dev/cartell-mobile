// Glyphs used by the app, keyed like the Flutter source so call sites read the same.
// Codepoints and fonts are taken from font_awesome_flutter 10.10.0 (Font Awesome 7 Free), the
// Flutter 3.41.9 MaterialIcons font and cupertino_icons 1.0.9. Add icons here as screens need them.

export type IconData = {
  codePoint: number;
  fontFamily: string;
  /** The glyph's advance width in ems, read from the font file, when it is not 1. */
  advance?: number;
};

// Font files in assets/fonts are named after their PostScript names, so these work on both
// platforms (spec 01 §4).
const FA_SOLID = 'FontAwesome7Free-Solid';
const FA_REGULAR = 'FontAwesome7Free-Regular';
const FA_BRANDS = 'FontAwesome7Brands-Regular';
const MATERIAL = 'MaterialIcons-Regular';
const CUPERTINO = 'CupertinoIcons';

/** FontAwesomeIcons.x (IconDataSolid / IconDataRegular / IconDataBrands, as each is declared). */
export const FontAwesomeIcons = {
  amazon: { codePoint: 0xf270, fontFamily: FA_BRANDS, advance: 0.875 },
  arrowLeft: { codePoint: 0xf060, fontFamily: FA_SOLID },
  arrowLeftLong: { codePoint: 0xf177, fontFamily: FA_SOLID, advance: 1.125 },
  arrowRightFromBracket: { codePoint: 0xf08b, fontFamily: FA_SOLID },
  arrowRightToBracket: { codePoint: 0xf090, fontFamily: FA_SOLID },
  arrowsRotate: { codePoint: 0xf021, fontFamily: FA_SOLID },
  batteryEmpty: { codePoint: 0xf244, fontFamily: FA_SOLID, advance: 1.25 },
  batteryFull: { codePoint: 0xf240, fontFamily: FA_SOLID, advance: 1.25 },
  carOn: { codePoint: 0xe4dd, fontFamily: FA_SOLID, advance: 0.875 },
  caretDown: { codePoint: 0xf0d7, fontFamily: FA_SOLID, advance: 0.75 },
  caretRight: { codePoint: 0xf0da, fontFamily: FA_SOLID, advance: 0.5 },
  check: { codePoint: 0xf00c, fontFamily: FA_SOLID, advance: 0.875 },
  circleCheck: { codePoint: 0xf058, fontFamily: FA_REGULAR },
  circleExclamation: { codePoint: 0xf06a, fontFamily: FA_SOLID },
  circleInfo: { codePoint: 0xf05a, fontFamily: FA_SOLID },
  circlePlus: { codePoint: 0xf055, fontFamily: FA_SOLID },
  circleQuestion: { codePoint: 0xf059, fontFamily: FA_REGULAR },
  circleXmark: { codePoint: 0xf057, fontFamily: FA_REGULAR },
  clipboardList: { codePoint: 0xf46d, fontFamily: FA_SOLID, advance: 0.75 },
  clockRotateLeft: {
    codePoint: 0xf1da,
    fontFamily: FA_SOLID,
    advance: 1.125,
  },
  cloudArrowDown: { codePoint: 0xf0ed, fontFamily: FA_SOLID, advance: 1.125 },
  cloudArrowUp: { codePoint: 0xf0ee, fontFamily: FA_SOLID, advance: 1.125 },
  comment: { codePoint: 0xf075, fontFamily: FA_REGULAR },
  doorOpen: { codePoint: 0xf52b, fontFamily: FA_SOLID, advance: 0.875 },
  download: { codePoint: 0xf019, fontFamily: FA_SOLID, advance: 0.875 },
  ellipsisVertical: {
    codePoint: 0xf142,
    fontFamily: FA_SOLID,
    advance: 0.25,
  },
  envelope: { codePoint: 0xf0e0, fontFamily: FA_REGULAR },
  exclamation: { codePoint: 0x21, fontFamily: FA_SOLID, advance: 0.25 },
  eye: { codePoint: 0xf06e, fontFamily: FA_REGULAR, advance: 1.125 },
  eyeSlash: { codePoint: 0xf070, fontFamily: FA_REGULAR, advance: 1.125 },
  faceAngry: { codePoint: 0xf556, fontFamily: FA_REGULAR },
  faceFrown: { codePoint: 0xf119, fontFamily: FA_REGULAR },
  faceGrinStars: { codePoint: 0xf587, fontFamily: FA_REGULAR },
  faceLaugh: { codePoint: 0xf599, fontFamily: FA_REGULAR },
  faceMeh: { codePoint: 0xf11a, fontFamily: FA_REGULAR },
  fingerprint: { codePoint: 0xf577, fontFamily: FA_SOLID },
  gear: { codePoint: 0xf013, fontFamily: FA_SOLID },
  headset: { codePoint: 0xf590, fontFamily: FA_SOLID, advance: 0.875 },
  houseCircleCheck: {
    codePoint: 0xe509,
    fontFamily: FA_SOLID,
    advance: 1.25,
  },
  houseCircleXmark: {
    codePoint: 0xe50b,
    fontFamily: FA_SOLID,
    advance: 1.25,
  },
  houseSignal: { codePoint: 0xe012, fontFamily: FA_SOLID, advance: 1.125 },
  leftLong: { codePoint: 0xf30a, fontFamily: FA_SOLID, advance: 1.125 },
  link: { codePoint: 0xf0c1, fontFamily: FA_SOLID, advance: 1.125 },
  lock: { codePoint: 0xf023, fontFamily: FA_SOLID, advance: 0.75 },
  magnifyingGlass: { codePoint: 0xf002, fontFamily: FA_SOLID },
  mapLocation: { codePoint: 0xf59f, fontFamily: FA_SOLID, advance: 1.25 },
  mapPin: { codePoint: 0xf276, fontFamily: FA_SOLID, advance: 0.625 },
  microchip: { codePoint: 0xf2db, fontFamily: FA_SOLID },
  pencil: { codePoint: 0xf303, fontFamily: FA_SOLID },
  phone: { codePoint: 0xf095, fontFamily: FA_SOLID },
  plus: { codePoint: 0x2b, fontFamily: FA_SOLID, advance: 0.875 },
  question: { codePoint: 0x3f, fontFamily: FA_SOLID, advance: 0.625 },
  rotate: { codePoint: 0xf2f1, fontFamily: FA_SOLID },
  rotateRight: { codePoint: 0xf2f9, fontFamily: FA_SOLID },
  rss: { codePoint: 0xf09e, fontFamily: FA_SOLID, advance: 0.875 },
  satelliteDish: { codePoint: 0xf7c0, fontFamily: FA_SOLID },
  towerBroadcast: {
    codePoint: 0xf519,
    fontFamily: FA_SOLID,
    advance: 1.125,
  },
  triangleExclamation: { codePoint: 0xf071, fontFamily: FA_SOLID },
  user: { codePoint: 0xf007, fontFamily: FA_REGULAR, advance: 0.875 },
  userGear: { codePoint: 0xf4fe, fontFamily: FA_SOLID, advance: 1.25 },
  userXmark: { codePoint: 0xf235, fontFamily: FA_SOLID, advance: 1.25 },
  wifi: { codePoint: 0xf1eb, fontFamily: FA_SOLID, advance: 1.125 },
  wrench: { codePoint: 0xf0ad, fontFamily: FA_SOLID, advance: 1.125 },
  x: { codePoint: 0x58, fontFamily: FA_SOLID, advance: 0.75 },
  xmark: { codePoint: 0xf00d, fontFamily: FA_SOLID, advance: 0.75 },
} satisfies Record<string, IconData>;

/** Icons.x (Material Icons). */
export const Icons = {
  arrow_back: { codePoint: 0xe092, fontFamily: MATERIAL },
  arrow_back_ios_new_rounded: { codePoint: 0xf570, fontFamily: MATERIAL },
  check_circle: { codePoint: 0xe159, fontFamily: MATERIAL },
  check_circle_outline: { codePoint: 0xe15a, fontFamily: MATERIAL },
  circle: { codePoint: 0xe163, fontFamily: MATERIAL },
  circle_outlined: { codePoint: 0xef53, fontFamily: MATERIAL },
  close: { codePoint: 0xe16a, fontFamily: MATERIAL },
  electrical_services: { codePoint: 0xe228, fontFamily: MATERIAL },
  email_outlined: { codePoint: 0xf018, fontFamily: MATERIAL },
  error: { codePoint: 0xe237, fontFamily: MATERIAL },
  error_outline: { codePoint: 0xe238, fontFamily: MATERIAL },
  help_outline: { codePoint: 0xe30b, fontFamily: MATERIAL },
  lightbulb_outline: { codePoint: 0xe37c, fontFamily: MATERIAL },
  lock_outline: { codePoint: 0xe3b1, fontFamily: MATERIAL },
  menu: { codePoint: 0xe3dc, fontFamily: MATERIAL },
  person_outline: { codePoint: 0xe497, fontFamily: MATERIAL },
  phone_outlined: { codePoint: 0xf290, fontFamily: MATERIAL },
  qr_code_scanner_rounded: { codePoint: 0xf00cc, fontFamily: MATERIAL },
  radio_button_checked: { codePoint: 0xe503, fontFamily: MATERIAL },
  radio_button_off: { codePoint: 0xe504, fontFamily: MATERIAL },
  router: { codePoint: 0xe542, fontFamily: MATERIAL },
  schedule: { codePoint: 0xe556, fontFamily: MATERIAL },
  sensors: { codePoint: 0xe576, fontFamily: MATERIAL },
  sync: { codePoint: 0xe62f, fontFamily: MATERIAL },
  travel_explore: { codePoint: 0xe67c, fontFamily: MATERIAL },
  visibility: { codePoint: 0xe6bd, fontFamily: MATERIAL },
  visibility_off: { codePoint: 0xe6be, fontFamily: MATERIAL },
  warning_amber_rounded: { codePoint: 0xf02a0, fontFamily: MATERIAL },
  wifi: { codePoint: 0xe6e7, fontFamily: MATERIAL },
  wifi_1_bar: { codePoint: 0xf07d8, fontFamily: MATERIAL },
  wifi_2_bar: { codePoint: 0xf07d9, fontFamily: MATERIAL },
  wifi_find: { codePoint: 0xf05a8, fontFamily: MATERIAL },
  wifi_off: { codePoint: 0xe6eb, fontFamily: MATERIAL },
} satisfies Record<string, IconData>;

/** CupertinoIcons.x: the cupertino_icons 1.0.9 font (Flutter 3.41.9 cupertino/icons.dart). */
export const CupertinoIcons = {
  check_mark_circled_solid: {
    codePoint: 0xf3ff,
    fontFamily: CUPERTINO,
    advance: 0.853515625,
  },
} satisfies Record<string, IconData>;
