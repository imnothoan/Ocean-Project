import type { pinArtwork } from './pinArtwork';
import type { Coordinates } from './reportLocation';

export type Place = {
  id: string;
  title: string;
  coordinate: Coordinates;
  color?: string;
  pin?: keyof typeof pinArtwork;
  weight?: number;
};
export type CameraFocus = { point: Coordinates };
export type MapViewProps = {
  places: Place[];
  onSelect: (id: string) => void;
  focus?: CameraFocus;
  onCluster?: (ids: string[]) => void;
  density?: boolean;
  interactiveControls?: boolean;
};
