export enum CultureType {
  MUSIC = "MUSIC",
  FILM = "FILM",
  ART = "ART",
  WRITING = "WRITING",
  OTHER = "OTHER",
}

export interface CulturePiece {
  id: string;
  title: string;
  type: CultureType;
  creator: string;
  source: string;
  description: string | null;
  url: string;
  curatedAt: string;
  tags: string[];
}
