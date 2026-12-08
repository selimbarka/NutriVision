import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';

import { Analyse } from '../models/analyse.model';
import { PhotoService } from '../services/photo.service';

/** Même limite que spring.servlet.multipart.max-file-size côté backend. */
const TAILLE_MAX_OCTETS = 3 * 1024 * 1024;

@Component({
  selector: 'app-upload',
  imports: [DecimalPipe],
  templateUrl: './upload.component.html',
  styleUrl: './upload.component.scss',
})
export class UploadComponent {
  private readonly photoService = inject(PhotoService);

  readonly fichier = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly analyse = signal<Analyse | null>(null);
  readonly indication = signal('');
  readonly enCours = signal<'analyse' | 'correction' | null>(null);
  readonly erreur = signal<string | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.libererPreview());
  }

  choisirFichier(event: Event): void {
    const fichier = (event.target as HTMLInputElement).files?.[0] ?? null;

    this.libererPreview();
    this.analyse.set(null);
    this.indication.set('');
    this.erreur.set(null);

    if (fichier && fichier.size > TAILLE_MAX_OCTETS) {
      this.fichier.set(null);
      this.erreur.set('Image trop volumineuse : 3 Mo maximum.');
      return;
    }

    this.fichier.set(fichier);
    this.previewUrl.set(fichier ? URL.createObjectURL(fichier) : null);
  }

  analyser(): void {
    const fichier = this.fichier();
    if (!fichier || this.analyse() || this.enCours()) {
      return;
    }

    this.enCours.set('analyse');
    this.erreur.set(null);
    this.photoService.uploadPhoto(fichier).subscribe({
      next: (analyse) => {
        this.analyse.set(analyse);
        this.enCours.set(null);
      },
      error: (err: HttpErrorResponse) => this.echec(err),
    });
  }

  corriger(): void {
    const analyse = this.analyse();
    const indication = this.indication().trim();
    if (!analyse || !indication || this.enCours()) {
      return;
    }

    this.enCours.set('correction');
    this.erreur.set(null);
    // La réponse est une nouvelle analyse (nouvel id) : la correction suivante
    // portera donc toujours sur l'analyse en vigueur.
    this.photoService.corrigerAnalyse(analyse.id, indication).subscribe({
      next: (corrigee) => {
        this.analyse.set(corrigee);
        this.indication.set('');
        this.enCours.set(null);
      },
      error: (err: HttpErrorResponse) => this.echec(err),
    });
  }

  private echec(err: HttpErrorResponse): void {
    this.enCours.set(null);
    // Le backend renvoie un ProblemDetail : { status, title, detail }.
    this.erreur.set(
      err.status === 0
        ? 'Serveur injoignable. Le backend est-il démarré ?'
        : (err.error?.detail ?? `Erreur ${err.status} : ${err.statusText}`),
    );
  }

  private libererPreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }
}
