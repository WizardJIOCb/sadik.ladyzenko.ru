import type { VisibilityType, PrivacyLocationType, ObjectType } from '../constants/defaults.js';

export interface Garden {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string | null;
  visibility: VisibilityType;
  coverImageUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
  commentCount: number;
  totalViews: number;
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  gardenId: string;
  slug: string;
  title: string;
  description: string | null;
  widthM: number;
  heightM: number;
  gridStepM: number;
  snapToGrid: boolean;
  lat: number | null;
  lon: number | null;
  timezone: string | null;
  locationLabel: string | null;
  privacyLocation: PrivacyLocationType;
  createdAt: string;
  updatedAt: string;
}

export interface PlanObjectStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  labelColor?: string;
}

export interface PlanObject {
  id: string;
  planId: string;
  type: ObjectType;
  name: string;
  xM: number;
  yM: number;
  wM: number;
  hM: number;
  rotationDeg: number;
  styleJson: PlanObjectStyle | null;
  metaJson: Record<string, unknown> | null;
  sortOrder: number;
  bed: BedData | null;
  createdAt: string;
  updatedAt: string;
}

export interface BedData {
  id: string;
  objectId: string;
  bedNumber: number | null;
  zone: string | null;
  hasTrellis: boolean;
  rowsCount: number;
  notes: string | null;
}

export interface StylePreset {
  id: string;
  style: PlanObjectStyle;
}

export interface PlanTemplate {
  id: string;
  title: string;
  description: string;
  canvas: {
    widthM: number;
    heightM: number;
    gridStepM: number;
    snapToGrid: boolean;
  };
  objects: Array<{
    type: ObjectType;
    name: string;
    xM: number;
    yM: number;
    wM: number;
    hM: number;
    stylePreset: string;
  }>;
}
