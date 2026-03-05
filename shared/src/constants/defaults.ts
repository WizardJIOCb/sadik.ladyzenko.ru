export const DEFAULT_THEME_ID = 'anyutin_light';

export const DEFAULT_QUIET_HOURS_START = '22:00';
export const DEFAULT_QUIET_HOURS_END = '08:00';

export const VISIBILITY = {
  PRIVATE: 'private',
  UNLISTED: 'unlisted',
  PUBLIC: 'public',
} as const;

export type VisibilityType = (typeof VISIBILITY)[keyof typeof VISIBILITY];

export const PRIVACY_LOCATION = {
  EXACT: 'exact',
  APPROX: 'approx',
  HIDDEN: 'hidden',
} as const;

export type PrivacyLocationType = (typeof PRIVACY_LOCATION)[keyof typeof PRIVACY_LOCATION];

export const OBJECT_TYPES = [
  'bed',
  'greenhouse',
  'tree',
  'bush',
  'compost',
  'path',
  'building',
  'zone',
  'label',
] as const;

export type ObjectType = (typeof OBJECT_TYPES)[number];

export const GRID_STEPS = [0.25, 0.5, 1.0] as const;
