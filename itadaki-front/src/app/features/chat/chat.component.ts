import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

import { MealAnalysis, MealDetail, RecipeSuggestion } from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import {
  AiPromptInputComponent,
  PromptEffort,
} from '../../shared/components/ai-prompt-input/ai-prompt-input.component';
import { ItadakiOrbComponent } from '../../shared/components/itadaki-orb.component';
import { MacroRingComponent } from '../../shared/components/macro-ring.component';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';
import { ITADAKI_ICONS } from '../../shared/ui/icons';
import { UiAnimatedNumberComponent } from '../../shared/ui/ui-animated-number.component';
import { UiButtonComponent } from '../../shared/ui/ui-button.component';
import { UiSpotlightCardComponent } from '../../shared/ui/ui-spotlight-card.component';

export type ChatMessage =
  | { id: string; role: 'user'; text?: string; imageUrl?: string; timestamp: string }
  | { id: string; role: 'assistant'; kind: 'analysis'; analysis: MealAnalysis; mealId: number; isLatest: boolean }
  | { id: string; role: 'assistant'; kind: 'recipe'; recipe: RecipeSuggestion; timestamp: string }
  | { id: string; role: 'assistant'; kind: 'error'; text: string };

const MAX_FILE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    LucideAngularModule,
    SourceBadgeComponent,
    AiPromptInputComponent,
    ItadakiOrbComponent,
    MacroRingComponent,
    UiButtonComponent,
    UiSpotlightCardComponent,
    UiAnimatedNumberComponent,
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss',
})
export class ChatComponent {
  private readonly api = inject(ItadakiApiService);
  private readonly router = inject(Router);
  readonly workspace = inject(WorkspaceStateService);
  readonly icons = ITADAKI_ICONS;

  /** Paramètre de route optionnel : /chat/:id */
  readonly id = input<string | undefined>(undefined);

  readonly scrollContainer = viewChild<ElementRef<HTMLElement>>('scrollContainer');
  readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  readonly cameraInput = viewChild<ElementRef<HTMLInputElement>>('cameraInput');

  readonly activeMeal = signal<MealDetail | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly loadingHistory = signal(false);
  readonly thinkingText = signal<string | null>(null);

  readonly coachMode = signal(false);
  readonly promptEffort = signal<PromptEffort>('Équilibré');
  readonly isDragging = signal(false);
  readonly pendingFile = signal<File | null>(null);
  readonly pendingPreviewUrl = signal<string | null>(null);
  readonly lightboxUrl = signal<string | null>(null);

  // Éditeur manuel inline
  readonly manualEditOpen = signal(false);
  manualDishName = '';
  manualCarbs = 0;
  manualFat = 0;
  manualProtein = 0;
  manualNote = '';

  draftText = '';

  private msgCounter = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearPendingFile());

    effect(() => {
      const mealIdParam = this.id();
      this.workspace.newChatTick();
      untracked(() => {
        this.manualEditOpen.set(false);
        if (!mealIdParam) {
          this.activeMeal.set(null);
          this.messages.set([]);
          this.clearPendingFile();
          this.coachMode.set(false);
          this.draftText = '';
          this.loadingHistory.set(false);
          return;
        }
        const numericId = Number(mealIdParam);
        if (Number.isFinite(numericId) && numericId > 0) {
          this.loadMealConversation(numericId);
        }
      });
    });
  }

  get previewAtwater(): number {
    const c = Math.max(0, Number(this.manualCarbs) || 0);
    const f = Math.max(0, Number(this.manualFat) || 0);
    const p = Math.max(0, Number(this.manualProtein) || 0);
    return Math.round(c * 4 + p * 4 + f * 9);
  }

  get canSend(): boolean {
    return !this.thinkingText() && (Boolean(this.pendingFile()) || this.draftText.trim().length > 0);
  }

  get composerPlaceholder(): string {
    if (this.pendingFile()) {
      return 'Optionnel : précisez le plat (ex. "2 burgers")…';
    }
    if (this.coachMode()) {
      return 'Demandez une recette au Coach MCP…';
    }
    if (this.activeMeal()) {
      return 'Corrigez cette analyse (ex. "risotto, 280 g")…';
    }
    return 'Joignez la photo d’un plat ou demandez au Coach…';
  }

  triggerFilePicker(): void {
    this.fileInput()?.nativeElement.click();
  }

  triggerCameraCapture(): void {
    this.cameraInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    if (file) {
      this.attachFile(file);
    }
    (event.target as HTMLInputElement).value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file && file.type.startsWith('image/')) {
      this.attachFile(file);
    }
  }

  onPaste(event: ClipboardEvent): void {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          this.attachFile(file);
          return;
        }
      }
    }
  }

  onVoiceError(message: string): void {
    this.pushError(message);
  }

  toggleCoachMode(): void {
    this.coachMode.update((v) => !v);
  }

  clearPendingFile(): void {
    const url = this.pendingPreviewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.pendingPreviewUrl.set(null);
    }
    this.pendingFile.set(null);
  }

  askQuickCoach(prompt: string): void {
    this.coachMode.set(true);
    this.draftText = prompt;
    this.send();
  }

  send(): void {
    if (!this.canSend) return;

    const file = this.pendingFile();
    const text = this.draftText.trim();
    this.draftText = '';

    // 1. Photo jointe -> nouveau scan Vision (POST /api/meals)
    if (file) {
      this.sendNewMealPhoto(file, text);
      return;
    }

    // 2. Mode Coach actif OU pas de repas actif -> Coach Cuisine MCP
    const currentMeal = this.activeMeal();
    if (this.coachMode() || !currentMeal) {
      this.sendCoachRequest(text);
      return;
    }

    // 3. Texte dans une conversation repas -> Ré-analyse IA (POST /api/meals/{id}/reanalyze)
    this.sendAiRefinement(currentMeal.id, text);
  }

  openManualEditor(analysis: MealAnalysis): void {
    this.manualDishName = analysis.dishName;
    this.manualCarbs = analysis.carbsG;
    this.manualFat = analysis.fatG;
    this.manualProtein = analysis.proteinG;
    this.manualNote = '';
    this.manualEditOpen.set(true);
    this.scrollToBottom();
  }

  submitManualCorrection(): void {
    const meal = this.activeMeal();
    if (!meal || !this.manualDishName.trim() || this.thinkingText()) return;

    const note = this.manualNote.trim() || 'Correction manuelle des valeurs';
    this.manualEditOpen.set(false);
    this.pushMessage({
      id: this.nextId(),
      role: 'user',
      text: `Correction manuelle : ${this.manualDishName.trim()} (${note})`,
      timestamp: new Date().toISOString(),
    });
    this.thinkingText.set('Recalcul Atwater et enregistrement de la nouvelle version…');
    this.scrollToBottom();

    this.api
      .correctManually(meal.id, {
        dishName: this.manualDishName.trim(),
        carbsG: Math.max(0, Number(this.manualCarbs) || 0),
        fatG: Math.max(0, Number(this.manualFat) || 0),
        proteinG: Math.max(0, Number(this.manualProtein) || 0),
        note,
      })
      .subscribe({
        next: (created) => {
          this.thinkingText.set(null);
          this.appendNewAnalysisVersion(meal.id, created);
          this.workspace.refreshAll();
        },
        error: (err: HttpErrorResponse) => {
          this.thinkingText.set(null);
          this.pushError(formatHttpError(err));
        },
      });
  }

  macroShare(analysis: MealAnalysis, part: 'carbs' | 'fat' | 'protein'): number {
    const cKcal = analysis.carbsG * 4;
    const fKcal = analysis.fatG * 9;
    const pKcal = analysis.proteinG * 4;
    const total = cKcal + fKcal + pKcal;
    if (total <= 0) return 33;
    if (part === 'carbs') return Math.round((cKcal / total) * 100);
    if (part === 'fat') return Math.round((fKcal / total) * 100);
    return Math.max(0, 100 - Math.round((cKcal / total) * 100) - Math.round((fKcal / total) * 100));
  }

  mealCaloriePct(calories: number): number {
    const target = this.workspace.todayBudget()?.targets.targetCalories ?? 2200;
    if (target <= 0) return 0;
    return Math.min(100, Math.round((calories / target) * 100));
  }

  private attachFile(file: File): void {
    this.clearPendingFile();
    if (file.size > MAX_FILE_BYTES) {
      this.pushError('Image trop volumineuse : 5 Mo maximum.');
      return;
    }
    this.pendingFile.set(file);
    this.pendingPreviewUrl.set(URL.createObjectURL(file));
    this.coachMode.set(false);
  }

  private sendNewMealPhoto(file: File, caption: string): void {
    const localPreview = URL.createObjectURL(file);
    this.clearPendingFile();
    this.activeMeal.set(null);
    this.messages.set([
      {
        id: this.nextId(),
        role: 'user',
        imageUrl: localPreview,
        text: caption || 'Analyse ce plat',
        timestamp: new Date().toISOString(),
      },
    ]);
    this.thinkingText.set('Compression JPEG & analyse visuelle par Groq Vision…');
    this.scrollToBottom();

    this.api.analyzeMeal(file, caption || undefined).subscribe({
      next: (created) => {
        URL.revokeObjectURL(localPreview);
        this.thinkingText.set(null);
        this.activeMeal.set(created);
        this.messages.set(this.buildMessagesFromMeal(created));
        this.workspace.refreshAll();
        void this.router.navigate(['/chat', created.id], { replaceUrl: true });
        this.scrollToBottom();
      },
      error: (err: HttpErrorResponse) => {
        URL.revokeObjectURL(localPreview);
        this.thinkingText.set(null);
        this.pushError(formatHttpError(err));
      },
    });
  }

  private sendAiRefinement(mealId: number, feedback: string): void {
    this.pushMessage({
      id: this.nextId(),
      role: 'user',
      text: feedback,
      timestamp: new Date().toISOString(),
    });
    this.thinkingText.set('Ré-analyse de la photo avec votre indication…');
    this.scrollToBottom();

    this.api.reanalyzeMeal(mealId, feedback).subscribe({
      next: (refined) => {
        this.thinkingText.set(null);
        this.appendNewAnalysisVersion(mealId, refined);
        this.workspace.refreshAll();
      },
      error: (err: HttpErrorResponse) => {
        this.thinkingText.set(null);
        this.pushError(formatHttpError(err));
      },
    });
  }

  private sendCoachRequest(preferences: string): void {
    const effort = this.promptEffort();
    const effortSuffix =
      effort === 'Rapide'
        ? ' (recette express en moins de 15 min)'
        : effort === 'Détaillé'
          ? ' (recette détaillée étape par étape avec astuces nutrition)'
          : '';
    const enrichedPreferences = preferences ? `${preferences}${effortSuffix}` : effortSuffix.trim();

    this.pushMessage({
      id: this.nextId(),
      role: 'user',
      text: preferences || 'Suggère-moi une recette adaptée à mes macros restantes',
      timestamp: new Date().toISOString(),
    });
    this.thinkingText.set('Calcul des macros restantes & recherche recette (Coach MCP)…');
    this.scrollToBottom();

    this.api.suggestRecipe(enrichedPreferences).subscribe({
      next: (recipe) => {
        this.thinkingText.set(null);
        this.pushMessage({
          id: this.nextId(),
          role: 'assistant',
          kind: 'recipe',
          recipe,
          timestamp: new Date().toISOString(),
        });
        this.scrollToBottom();
      },
      error: (err: HttpErrorResponse) => {
        this.thinkingText.set(null);
        this.pushError(formatHttpError(err));
      },
    });
  }

  private loadMealConversation(mealId: number): void {
    this.loadingHistory.set(true);
    this.api.getMeal(mealId).subscribe({
      next: (meal) => {
        this.activeMeal.set(meal);
        this.messages.set(this.buildMessagesFromMeal(meal));
        this.loadingHistory.set(false);
        this.scrollToBottom();
      },
      error: (err: HttpErrorResponse) => {
        this.loadingHistory.set(false);
        this.activeMeal.set(null);
        this.messages.set([{ id: this.nextId(), role: 'assistant', kind: 'error', text: formatHttpError(err) }]);
      },
    });
  }

  private buildMessagesFromMeal(meal: MealDetail): ChatMessage[] {
    // Chronologique : v1 -> v2 -> v3
    const ordered = [...meal.analyses].sort((a, b) => a.version - b.version);
    const latestVersion = ordered.at(-1)?.version ?? 1;
    const thread: ChatMessage[] = [];

    ordered.forEach((analysis, index) => {
      if (index === 0) {
        thread.push({
          id: `u-init-${meal.id}`,
          role: 'user',
          imageUrl: meal.imageUrl,
          text: analysis.userFeedback || 'Analyse ce repas',
          timestamp: meal.eatenAt,
        });
      } else {
        const promptText =
          analysis.source === 'USER_MANUAL'
            ? `Correction manuelle : ${analysis.dishName}${analysis.userFeedback ? ' — ' + analysis.userFeedback : ''}`
            : analysis.userFeedback || 'Ré-analyse demandée';
        thread.push({
          id: `u-v-${analysis.id}`,
          role: 'user',
          text: promptText,
          timestamp: analysis.analyzedAt,
        });
      }

      thread.push({
        id: `a-v-${analysis.id}`,
        role: 'assistant',
        kind: 'analysis',
        analysis,
        mealId: meal.id,
        isLatest: analysis.version === latestVersion,
      });
    });

    return thread;
  }

  private appendNewAnalysisVersion(mealId: number, analysis: MealAnalysis): void {
    this.messages.update((list) => [
      ...list.map((msg) =>
        msg.role === 'assistant' && msg.kind === 'analysis' ? { ...msg, isLatest: false } : msg,
      ),
      {
        id: this.nextId(),
        role: 'assistant',
        kind: 'analysis',
        analysis,
        mealId,
        isLatest: true,
      },
    ]);
    this.activeMeal.update((m) =>
      m ? { ...m, currentAnalysis: analysis, analyses: [analysis, ...m.analyses] } : m,
    );
    this.scrollToBottom();
  }

  private pushMessage(message: ChatMessage): void {
    this.messages.update((list) => [...list, message]);
  }

  private pushError(text: string): void {
    this.pushMessage({ id: this.nextId(), role: 'assistant', kind: 'error', text });
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    queueMicrotask(() => {
      const el = this.scrollContainer()?.nativeElement;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    });
  }

  private nextId(): string {
    this.msgCounter += 1;
    return `msg-${Date.now()}-${this.msgCounter}`;
  }
}
