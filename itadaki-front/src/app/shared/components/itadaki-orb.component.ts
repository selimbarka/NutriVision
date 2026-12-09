import { Component, input } from '@angular/core';

/**
 * Orbe culinaire animé (inspiration Rive / Aceternity) :
 * respire doucement au repos dans le Hero et accélère son aura orange + vert sauge pendant l'analyse IA.
 */
@Component({
  selector: 'app-itadaki-orb',
  standalone: true,
  template: `
    <div
      class="orb-wrap"
      [class.sm]="size() === 'sm'"
      [class.thinking]="thinking()"
      aria-hidden="true"
    >
      <span class="orb-halo"></span>
      <span class="orb-ring ring-a"></span>
      <span class="orb-ring ring-b"></span>
      <span class="orb-core">
        <span class="orb-blob blob-orange"></span>
        <span class="orb-blob blob-sage"></span>
        <span class="orb-shine"></span>
      </span>
    </div>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .orb-wrap {
      position: relative;
      width: 72px;
      height: 72px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.sm {
        width: 34px;
        height: 34px;
      }
    }

    .orb-halo {
      position: absolute;
      inset: -14%;
      border-radius: 50%;
      background: radial-gradient(circle, var(--aurora-orange) 0%, var(--aurora-sage) 48%, transparent 72%);
      filter: blur(12px);
      animation: orbBreath 4.2s ease-in-out infinite;
    }

    .orb-ring {
      position: absolute;
      inset: 2px;
      border-radius: 50%;
      border: 1.5px solid transparent;
      background: conic-gradient(from 0deg, var(--accent), var(--primary), transparent 65%) border-box;
      -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      opacity: 0.72;
      animation: orbSpin 7s linear infinite;

      &.ring-b {
        inset: -3px;
        opacity: 0.35;
        animation-direction: reverse;
        animation-duration: 11s;
      }
    }

    .orb-core {
      position: relative;
      width: 78%;
      height: 78%;
      border-radius: 50%;
      overflow: hidden;
      background: radial-gradient(circle at 30% 25%, #2a3441 0%, #0d1218 75%);
      box-shadow:
        inset 0 2px 10px rgba(255, 255, 255, 0.25),
        0 8px 22px rgba(249, 115, 22, 0.25),
        0 0 18px rgba(34, 197, 94, 0.22);

      [data-theme='light'] & {
        background: radial-gradient(circle at 30% 25%, #fff7ed 0%, #dcfce7 80%);
      }
    }

    .orb-blob {
      position: absolute;
      width: 75%;
      height: 75%;
      border-radius: 50%;
      filter: blur(8px);
      mix-blend-mode: screen;

      [data-theme='light'] & {
        mix-blend-mode: multiply;
        opacity: 0.72;
      }

      &.blob-orange {
        top: -12%;
        left: -10%;
        background: radial-gradient(circle, #fb923c 0%, #f97316 55%, transparent 80%);
        animation: blobDriftA 5.5s ease-in-out infinite;
      }

      &.blob-sage {
        bottom: -14%;
        right: -12%;
        background: radial-gradient(circle, #4ade80 0%, #22c55e 55%, transparent 80%);
        animation: blobDriftB 6.2s ease-in-out infinite;
      }
    }

    .orb-shine {
      position: absolute;
      top: 12%;
      left: 18%;
      width: 34%;
      height: 22%;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.52);
      filter: blur(2px);
      transform: rotate(-22deg);
    }

    .orb-wrap.thinking {
      .orb-halo {
        animation-duration: 1.4s;
        filter: blur(15px);
      }
      .orb-ring {
        animation-duration: 1.8s;
        opacity: 0.95;
      }
      .orb-blob {
        animation-duration: 1.6s;
      }
    }

    @keyframes orbSpin {
      to {
        transform: rotate(360deg);
      }
    }

    @keyframes orbBreath {
      0%,
      100% {
        transform: scale(0.95);
        opacity: 0.75;
      }
      50% {
        transform: scale(1.1);
        opacity: 1;
      }
    }

    @keyframes blobDriftA {
      0%,
      100% {
        transform: translate(0, 0) scale(1);
      }
      50% {
        transform: translate(22%, 18%) scale(1.18);
      }
    }

    @keyframes blobDriftB {
      0%,
      100% {
        transform: translate(0, 0) scale(1);
      }
      50% {
        transform: translate(-20%, -16%) scale(1.15);
      }
    }
  `,
})
export class ItadakiOrbComponent {
  readonly size = input<'lg' | 'sm'>('lg');
  readonly thinking = input<boolean>(false);
}
