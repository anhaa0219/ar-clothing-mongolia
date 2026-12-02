export type GarmentCategory = 'top' | 'bottom' | 'dress' | 'shoes';

type Side = 'left' | 'right';
type Joint = 'Shoulder' | 'Elbow' | 'Wrist' | 'Hip' | 'Knee' | 'Ankle' | 'Heel' | 'Toe';

/** Body point named from the wearer's point of view, e.g. `leftShoulder`. */
export type PointName = `${Side}${Joint}`;

/** [x, y] in garment-image pixels (or video pixels for a live pose). */
export type Point = [number, number];

export type GarmentPoints = Partial<Record<PointName, Point>>;

export type BoneName =
  | 'torso'
  | 'skirt'
  | 'pelvis'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'leftThigh'
  | 'leftShin'
  | 'rightThigh'
  | 'rightShin'
  | 'shaft'
  | 'foot';

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  layer: number;
  imageUrl: string;
  partsUrl: string;
  width: number;
  height: number;
  points: GarmentPoints;
}
