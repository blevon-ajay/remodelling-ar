export type RoomId = 'kitchen' | 'bath';
export type Option = { id: string; name: string; price?: number; icon?: string; hex?: string; tex?: string | null };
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
