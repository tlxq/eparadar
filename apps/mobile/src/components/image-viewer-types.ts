export type PhotoOrigin = { x: number; y: number; width: number; height: number; radius: number };

export type ViewerPhoto = {
  id: string;
  url: string;
  cacheKey?: string | null;
  memoryOnly?: boolean;
  label: string;
};

export type ViewerState = {
  photos: ViewerPhoto[];
  index: number;
  origin: PhotoOrigin | null;
};
