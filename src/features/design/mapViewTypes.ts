import type { Coordinates } from './reportLocation';

export type Place = { id: string; title: string; coordinate: Coordinates; color?: string };
export type CameraFocus = { point: Coordinates };
export type MapViewProps = {
  places: Place[];
  onSelect: (id: string) => void;
  focus?: CameraFocus;
  interactiveControls?: boolean;
};
