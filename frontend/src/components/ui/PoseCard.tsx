import type { ReactNode } from 'react';
import { Activity, Camera, Clock, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Badge } from './Badge';

export interface PoseCardProps {
  sanskritName: string;
  commonNameEn: string;
  commonNameTa: string;
  difficulty: 'gentle' | 'moderate' | 'restorative';
  durationSeconds: number;
  cameraView: 'front' | 'side' | 'either';
  primaryMuscle: string;
  provenanceLabel: string;
  suitabilityNote: string;
  surface?: 'dark' | 'light';
  actions?: ReactNode;
  className?: string;
}

export function PoseCard({
  sanskritName,
  commonNameEn,
  commonNameTa,
  difficulty,
  durationSeconds,
  cameraView,
  primaryMuscle,
  provenanceLabel,
  suitabilityNote,
  surface = 'light',
  actions,
  className = '',
}: PoseCardProps) {
  const isLight = surface === 'light';

  return (
    <article
      className={cn(
        'flex flex-col justify-between rounded-xl border-2 p-5 transition',
        isLight
          ? 'border-[#211F1B] bg-[#FAF6EC] text-[#211F1B] shadow-[5px_6px_0_rgba(170,137,80,0.48)] hover:border-[#294C36]'
          : 'border-[#AA8950]/45 bg-[#192D21] text-[#FAF6EC] shadow-[0_18px_42px_-16px_rgba(10,18,13,0.72)] hover:border-[#E9A6B7]/60',
        className
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className={cn(
                'font-numeric text-xs font-semibold tracking-wider uppercase',
                isLight ? 'text-[#A94C36]' : 'text-[#E9A6B7]'
              )}
            >
              {sanskritName}
            </span>
            <h3 className="font-display mt-0.5 text-xl font-bold tracking-tight">{commonNameEn}</h3>
            <p
              className={cn(
                'font-tamil text-xs font-medium',
                isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
              )}
            >
              {commonNameTa}
            </p>
          </div>
          <Badge variant={difficulty === 'restorative' ? 'blossom' : 'moss'} surface={surface}>
            {difficulty}
          </Badge>
        </div>

        <dl
          className={cn(
            'mt-4 grid gap-2.5 border-t pt-4 text-xs',
            isLight ? 'border-[#AA8950]/30' : 'border-[#AA8950]/20'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <dt
              className={cn(
                'inline-flex items-center gap-1.5',
                isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
              )}
            >
              <Clock className="h-3.5 w-3.5 text-[#AA8950]" aria-hidden="true" />
              <span>Hold Duration</span>
            </dt>
            <dd className="font-numeric font-semibold">{durationSeconds}s</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt
              className={cn(
                'inline-flex items-center gap-1.5',
                isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
              )}
            >
              <Camera className="h-3.5 w-3.5 text-[#AA8950]" aria-hidden="true" />
              <span>Camera View</span>
            </dt>
            <dd className="capitalize font-medium">{cameraView}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt
              className={cn(
                'inline-flex items-center gap-1.5',
                isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
              )}
            >
              <Activity className="h-3.5 w-3.5 text-[#AA8950]" aria-hidden="true" />
              <span>Intended Focus</span>
            </dt>
            <dd className="text-right font-medium">{primaryMuscle}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt
              className={cn(
                'inline-flex items-center gap-1.5',
                isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#AA8950]" aria-hidden="true" />
              <span>Rule Status</span>
            </dt>
            <dd>
              <Badge variant="stone">{provenanceLabel}</Badge>
            </dd>
          </div>
        </dl>

        <p
          className={cn(
            'mt-3 text-xs leading-relaxed',
            isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
          )}
        >
          {suitabilityNote}
        </p>
      </div>

      {actions && (
        <div
          className={cn(
            'mt-4 flex items-center justify-end gap-2 border-t pt-3',
            isLight ? 'border-[#AA8950]/25' : 'border-[#AA8950]/20'
          )}
        >
          {actions}
        </div>
      )}
    </article>
  );
}
