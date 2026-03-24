export type TemplateType = 'trading-card' | 'pinback-button' | 'large-button';

export interface CardData {
  id: string;
  imageUrl: string | null;
  title?: string;
}

export enum PageSize {
  Letter = 'Letter', // 8.5 x 11 in
  A4 = 'A4',          // 8.27 x 11.69 in
  Photo4x6 = 'Photo4x6' // 4 x 6 in
}

export interface PrintSettings {
  pageSize: PageSize;
  showCutLines: boolean;
  gap: number; // inches
  orientation: 'portrait' | 'landscape'; // Card orientation, usually portrait (2.5x3.5)
}

export interface AIState {
  isGenerating: boolean;
  error: string | null;
}
