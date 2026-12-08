import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PhotoHistorique } from '../models/photo-historique.model';
import { PhotoService } from '../services/photo.service';

@Component({
  selector: 'app-historique',
  imports: [DatePipe, DecimalPipe, RouterLink],
  templateUrl: './historique.component.html',
  styleUrl: './historique.component.scss',
})
export class HistoriqueComponent implements OnInit {
  private readonly photoService = inject(PhotoService);

  readonly photos = signal<PhotoHistorique[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    this.photoService.getHistorique().subscribe({
      next: (photos) => {
        this.photos.set(photos);
        this.chargement.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.chargement.set(false);
        this.erreur.set(
          err.status === 0
            ? 'Serveur injoignable. Le backend est-il démarré ?'
            : (err.error?.detail ?? `Erreur ${err.status} : ${err.statusText}`),
        );
      },
    });
  }
}
