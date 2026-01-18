
export interface PrintFile {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
}

export interface PrintStatus {
  isPrinting: boolean;
  progress: number;
  currentFile: string | null;
}

export interface AIAdvice {
  summary: string;
  recommendations: string[];
}
