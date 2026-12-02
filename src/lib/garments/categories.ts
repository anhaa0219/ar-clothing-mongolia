import type { BoneName, GarmentCategory, PointName } from '@/types/garment';

/** MediaPipe Pose landmark index for each point. Left is the lower number. */
export const LANDMARK_INDEX: Record<PointName, number> = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftHeel: 29,
  rightHeel: 30,
  leftToe: 31,
  rightToe: 32,
};

/** Region ids stored in parts.png (pixel value = id × REGION_PNG_STEP). */
export const REGION = {
  none: 0,
  torso: 1,
  leftSleeve: 2,
  rightSleeve: 3,
  leftLeg: 4,
  rightLeg: 5,
  skirt: 6,
  shoe: 7,
} as const;

export type RegionId = (typeof REGION)[keyof typeof REGION];

export const REGION_PNG_STEP = 36;

export interface BoneDef {
  name: BoneName;
  kind: 'segment' | 'quad';
  points: PointName[];
}

export interface CategoryTemplate {
  required: PointName[];
  optional: PointName[];
  visible: PointName[];
  bones: BoneDef[];
  layer: number;
  framing: 'upper' | 'full';
  widthPair: [PointName, PointName] | null;
}

const TORSO: BoneDef = {
  name: 'torso',
  kind: 'quad',
  points: ['leftShoulder', 'rightShoulder', 'rightHip', 'leftHip'],
};

const ARMS: BoneDef[] = [
  { name: 'leftUpperArm', kind: 'segment', points: ['leftShoulder', 'leftElbow'] },
  { name: 'leftForearm', kind: 'segment', points: ['leftElbow', 'leftWrist'] },
  { name: 'rightUpperArm', kind: 'segment', points: ['rightShoulder', 'rightElbow'] },
  { name: 'rightForearm', kind: 'segment', points: ['rightElbow', 'rightWrist'] },
];

const ARM_POINTS: PointName[] = ['leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'];
const TORSO_POINTS: PointName[] = ['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'];

export const CATEGORY_TEMPLATES: Record<GarmentCategory, CategoryTemplate> = {
  top: {
    required: TORSO_POINTS,
    optional: ARM_POINTS,
    visible: TORSO_POINTS,
    bones: [TORSO, ...ARMS],
    layer: 2,
    framing: 'upper',
    widthPair: ['leftShoulder', 'rightShoulder'],
  },
  bottom: {
    required: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'],
    optional: [],
    visible: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee'],
    bones: [
      { name: 'pelvis', kind: 'segment', points: ['rightHip', 'leftHip'] },
      { name: 'leftThigh', kind: 'segment', points: ['leftHip', 'leftKnee'] },
      { name: 'leftShin', kind: 'segment', points: ['leftKnee', 'leftAnkle'] },
      { name: 'rightThigh', kind: 'segment', points: ['rightHip', 'rightKnee'] },
      { name: 'rightShin', kind: 'segment', points: ['rightKnee', 'rightAnkle'] },
    ],
    layer: 1,
    framing: 'full',
    widthPair: ['leftHip', 'rightHip'],
  },
  dress: {
    required: [...TORSO_POINTS, 'leftKnee', 'rightKnee'],
    optional: ARM_POINTS,
    visible: TORSO_POINTS,
    bones: [
      TORSO,
      { name: 'skirt', kind: 'quad', points: ['leftHip', 'rightHip', 'rightKnee', 'leftKnee'] },
      ...ARMS,
    ],
    layer: 2,
    framing: 'full',
    widthPair: ['leftShoulder', 'rightShoulder'],
  },
  shoes: {
    required: ['leftAnkle', 'leftHeel', 'leftToe'],
    optional: [],
    visible: ['leftAnkle', 'rightAnkle'],
    bones: [
      { name: 'shaft', kind: 'segment', points: ['leftHeel', 'leftAnkle'] },
      { name: 'foot', kind: 'segment', points: ['leftHeel', 'leftToe'] },
    ],
    layer: 3,
    framing: 'full',
    widthPair: null,
  },
};

/** Bones a vertex in each region may follow. `none` (empty) means "all bones of the garment". */
export const REGION_BONES: Record<RegionId, BoneName[]> = {
  [REGION.none]: [],
  [REGION.torso]: ['torso'],
  [REGION.leftSleeve]: ['torso', 'leftUpperArm', 'leftForearm'],
  [REGION.rightSleeve]: ['torso', 'rightUpperArm', 'rightForearm'],
  [REGION.leftLeg]: ['pelvis', 'leftThigh', 'leftShin'],
  [REGION.rightLeg]: ['pelvis', 'rightThigh', 'rightShin'],
  [REGION.skirt]: ['torso', 'skirt'],
  [REGION.shoe]: ['shaft', 'foot'],
};
