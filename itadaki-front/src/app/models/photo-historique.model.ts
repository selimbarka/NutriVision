import { Analyse } from './analyse.model';

/** Miroir de PhotoHistoriqueDTO (backend Spring). */
export interface PhotoHistorique {
  photoId: number;
  /** URL relative, utilisable telle quelle dans <img [src]>, ex. "/api/photos/1/image" */
  imageUrl: string;
  /** LocalDateTime sérialisé en ISO 8601 */
  dateUpload: string;
  /** De la plus récente (analyse en vigueur, avec nomPlat et calories) à la plus ancienne */
  analyses: Analyse[];
}
