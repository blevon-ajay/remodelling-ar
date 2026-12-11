export type RoomId = 'kitchen' | 'bath';
export type Option = {
  id: string;
  name: string;
  price?: number;
  icon?: string;
  hex?: string;
  tex?: string | null;
  /** Showroom grouping used for the filter pills (door profile or finish type). */
  group?: string;
  /** A starter look: the selections it applies. */
  preset?: Record<string, string>;
  /** The custom color slot the user types in. */
  custom?: number;
};
export type Part = {
  id: string;
  name: string;
  unit: 'lf' | 'sqft' | 'ea';
  build: boolean;
  ck: string | null;
  opts: Option[];
  colors: Option[] | null;
};
export type Catalog = Record<RoomId, Part[]>;
