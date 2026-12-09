import { HttpErrorResponse } from '@angular/common/http';

export function formatHttpError(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'Serveur injoignable. Vérifiez que le backend Spring Boot tourne sur le port 8080.';
  }
  const detail = err.error?.detail;
  if (typeof detail === 'string' && detail.trim().length > 0) {
    return detail;
  }
  return `Erreur ${err.status} : ${err.statusText || 'Requête échouée'}`;
}
