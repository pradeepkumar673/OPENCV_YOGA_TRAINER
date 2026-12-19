import type { ReactNode } from 'react';
import { Activity, Camera, Clock, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Badge } from './Badge';
import { PoseReferenceIllustration } from './PoseReferenceIllustration';

export interface PoseCardProps {
  poseSlug?: string;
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
  poseSlug,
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
  const isDark = surface === 'dark';

  return (
    <article
      className={cn(
        'flex flex-col justify-between rounded-xl border p-6 transition-colors duration-150',
        isDark
          ? 'border-[#B9A16A]/30 bg-[#183629] text-[#FAF7EF] hover:border-[#B9A16A]'
          : 'border-[#242923]/12 bg-[#FAF7EF] text-[#242923] hover:border-[#183629]/45',
        className
      )}
    >
      <div>
        {poseSlug && (
          <PoseReferenceIllustration poseSlug={poseSlug} title={commonNameEn} className="mb-4" />
        )}
        {poseSlug && (
          <PoseReferenceIllustration
            poseSlug={poseSlug}
            title={commonNameEn}
            className="mb-4"
          />
        )}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={cn(
                'text-[11px] font-semibold tracking-[0.16em] uppercase',
                isDark ? 'text-[#B9A16A]' : 'text-[#556348]'
              )}
            >
              {sanskritName}
            </span>
            <h3
              className={cn(
                'font-editorial mt-1 text-2xl leading-tight font-semibold',
                isDark ? 'text-[#FAF7EF]' : 'text-[#10271D]'
              )}
            >
              {commonNameEn}
            </h3>
            <p
              className={cn(
                'font-tamil mt-0.5 text-xs',
                isDark ? 'text-[#FAF7EF]/70' : 'text-[#242923]/70'
              )}
            >
              {commonNameTa}
            </p>
          </div>
          <Badge surface={surface} variant={difficulty === 'restorative' ? 'gold' : 'moss'}>
            {difficulty}
          </Badge>
        </div>

        <dl
          className={cn(
            'mt-4 grid gap-2.5 border-t pt-4 text-xs',
            isDark ? 'border-[#B9A16A]/20' : 'border-[#242923]/10'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 opacity-75">
              <Clock className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
              <span>Hold Duration</span>
            </dt>
            <dd className="font-mono font-medium tabular-nums">{durationSeconds}s</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 opacity-75">
              <Camera className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
              <span>Camera View</span>
            </dt>
            <dd className="font-medium capitalize">{cameraView}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 opacity-75">
              <Activity className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
              <span>Intended Focus</span>
            </dt>
            <dd className="text-right font-medium">{primaryMuscle}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 opacity-75">
              <ShieldCheck className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
              <span>Rule Status</span>
            </dt>
            <dd>
              <Badge surface={surface} variant="stone">
                {provenanceLabel}
              </Badge>
            </dd>
          </div>
        </dl>

        <div
          className={cn(
            'mt-4 rounded-lg border p-3 text-xs leading-relaxed',
            isDark
              ? 'border-[#B9A16A]/20 bg-[#10271D]/70 text-[#FAF7EF]/80'
              : 'border-[#242923]/10 bg-[#F3EBD8]/70 text-[#242923]/80'
          )}
        >
          {suitabilityNote}
        </div>
      </div>

      {actions && (
        <div
          className={cn(
            'mt-4 flex items-center justify-end gap-2 border-t pt-3',
            isDark ? 'border-[#B9A16A]/20' : 'border-[#242923]/10'
          )}
        >
          {actions}
        </div>
      )}
    </article>
  );
}
