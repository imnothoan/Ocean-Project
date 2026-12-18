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
  /** Optional area, [[south, west], [north, east]], to show when there are no places to fit. */
  bounds?: [[number, number], [number, number]];
  /** Optional: pin the zoom buttons (44px targets) this far from the map's bottom-right corner. */
  zoomPosition?: { right: number; bottom: number };
};
