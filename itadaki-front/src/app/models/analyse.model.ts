/** Miroir de AnalyseDTO (backend Spring). */
export interface Analyse {
  id: number;
  photoId: number;
  nomPlat: string;
  /** grammes */
  glucides: number;
  /** grammes */
  lipides: number;
  /** grammes */
  proteines: number;
  /** kcal */
  calories: number;
  /** LocalDateTime sérialisé en ISO 8601, ex. "2026-12-07T12:30:00" */
  dateAnalyse: string;
  corrigee: boolean;
}
