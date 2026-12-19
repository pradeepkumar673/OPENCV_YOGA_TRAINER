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
  actions,
  className = '',
}: PoseCardProps) {
  return (
    <article
      className={cn(
        'flex flex-col justify-between rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6 text-[#202824] transition-colors duration-150 hover:border-[#779B83]',
        className
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-medium tracking-wider text-[#315C47] uppercase">
              {sanskritName}
            </span>
            <h3 className="font-title mt-0.5 text-lg font-semibold text-[#202824]">
              {commonNameEn}
            </h3>
            <p className="font-tamil text-xs text-[#58605B]">{commonNameTa}</p>
          </div>
          <Badge variant={difficulty === 'restorative' ? 'blossom' : 'moss'}>{difficulty}</Badge>
        </div>

        <dl className="mt-4 grid gap-2.5 border-t border-[#DCE5DE] pt-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-[#58605B]">
              <Clock className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>Hold Duration</span>
            </dt>
            <dd className="font-mono font-medium text-[#202824]">{durationSeconds}s</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-[#58605B]">
              <Camera className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>Camera View</span>
            </dt>
            <dd className="font-medium text-[#202824] capitalize">{cameraView}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-[#58605B]">
              <Activity className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>Intended Focus</span>
            </dt>
            <dd className="text-right font-medium text-[#202824]">{primaryMuscle}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-[#58605B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>Rule Status</span>
            </dt>
            <dd>
              <Badge variant="stone">{provenanceLabel}</Badge>
            </dd>
          </div>
        </dl>

        <div className="mt-3 rounded-lg border border-[#DCE5DE] bg-[#EFEFEB] p-3">
          <p className="text-xs leading-relaxed text-[#58605B]">{suitabilityNote}</p>
        </div>
      </div>

      {actions && (
        <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#DCE5DE] pt-3">
          {actions}
        </div>
      )}
    </article>
  );
}
