import { HttpErrorResponse } from '@angular/common/http';

import { formatHttpError } from './http-error.util';

describe('formatHttpError', () => {
  it('returns unreachable message when status is 0', () => {
    const err = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
    expect(formatHttpError(err)).toContain('Serveur injoignable');
  });

  it('returns RFC 7807 detail when present', () => {
    const err = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      error: { detail: 'Image trop volumineuse' },
    });
    expect(formatHttpError(err)).toBe('Image trop volumineuse');
  });

  it('falls back to status code and statusText', () => {
    const err = new HttpErrorResponse({ status: 502, statusText: 'Bad Gateway', error: { detail: '   ' } });
    expect(formatHttpError(err)).toBe('Erreur 502 : Bad Gateway');

    const noText = { status: 500, statusText: '' } as HttpErrorResponse;
    expect(formatHttpError(noText)).toBe('Erreur 500 : Requête échouée');
  });
});
