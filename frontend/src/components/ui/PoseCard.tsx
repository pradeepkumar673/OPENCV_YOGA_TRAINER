import { useState, type ReactNode } from 'react';
import { Activity, Camera, ChevronDown, ChevronUp, Clock, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Badge } from './Badge';
import { Button } from './Button';
import { ConfidentialFolder } from './ConfidentialFolder';
import { PoseReferenceIllustration } from './PoseReferenceIllustration';

export interface PoseCardProps {
  poseSlug?: string;
  imageUrl?: string | null;
  sanskritName: string;
  commonNameEn: string;
  commonNameTa: string;
  difficulty: 'gentle' | 'moderate' | 'restorative';
  durationSeconds: number;
  cameraView: 'front' | 'side' | 'either';
  primaryMuscle: string;
  provenanceLabel: string;
  suitabilityNote: string;
  instructionsEn?: string;
  instructionsTa?: string;
  breathingCueEn?: string;
  topLeftLabel?: string;
  surface?: 'dark' | 'light';
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function PoseCard({
  poseSlug,
  imageUrl,
  sanskritName,
  commonNameEn,
  commonNameTa,
  difficulty,
  durationSeconds,
  cameraView,
  primaryMuscle,
  provenanceLabel,
  suitabilityNote,
  instructionsEn,
  instructionsTa,
  breathingCueEn,
  topLeftLabel,
  surface = 'light',
  actions,
  footer,
  className = '',
}: PoseCardProps) {
  const [folderOpen, setFolderOpen] = useState(false);
  const isDark = surface === 'dark';

  const coverNode = (
    <div className="flex h-full w-full flex-col justify-between border border-[#B9A16A]/55 bg-[#10271D] text-[#FAF7EF]">
      {/* Large posture reference poster frame */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-[#B9A16A]/40 bg-[#0D1E16]">
        {poseSlug ? (
          <PoseReferenceIllustration
            poseSlug={poseSlug}
            imageUrl={imageUrl}
            title={commonNameEn}
            className="h-full w-full rounded-none border-0"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#183629] px-4 text-center">
            <Activity className="h-7 w-7 text-[#B9A16A]/80" aria-hidden="true" />
            <span className="font-editorial text-[11px] tracking-widest text-[#FAF7EF]/80 uppercase">
              Posture Reference
            </span>
          </div>
        )}

        {topLeftLabel && (
          <span className="absolute top-2 left-2 rounded-sm border border-[#B9A16A]/65 bg-[#10271D]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FAF7EF]">
            {topLeftLabel}
          </span>
        )}

        <div className="absolute top-2 right-2 flex flex-wrap gap-1">
          <Badge surface="dark" variant={difficulty === 'restorative' ? 'gold' : 'moss'}>
            {difficulty}
          </Badge>
        </div>
        <span className="absolute bottom-2 left-2 rounded-sm border border-[#B9A16A]/65 bg-[#10271D]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F3EBD8] tabular-nums">
          {durationSeconds}s hold
        </span>
      </div>

      {/* Closed-state structured telemetry */}
      <div className="flex flex-1 flex-col justify-between p-3.5 pr-6">
        <div>
          <span className="block truncate text-[10px] font-semibold tracking-[0.14em] text-[#B9A16A] uppercase">
            {sanskritName}
          </span>
          <h3 className="font-editorial mt-0.5 line-clamp-1 text-base leading-snug font-bold text-[#FAF7EF]">
            {commonNameEn}
          </h3>
          <p className="font-tamil mt-0.5 line-clamp-1 text-[11px] text-[#FAF7EF]/75">
            {commonNameTa}
          </p>
          {instructionsEn && (
            <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-[#FAF7EF]/85">
              {instructionsEn}
            </p>
          )}
        </div>

        <dl className="mt-2.5 space-y-1 border-t border-[#B9A16A]/25 pt-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex shrink-0 items-center gap-1 text-[#B9A16A]">
              <Camera className="h-3 w-3" aria-hidden="true" />
              <span>Camera</span>
            </dt>
            <dd className="truncate text-right font-medium text-[#FAF7EF] capitalize">
              {cameraView}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex shrink-0 items-center gap-1 text-[#B9A16A]">
              <Activity className="h-3 w-3" aria-hidden="true" />
              <span>Focus</span>
            </dt>
            <dd className="truncate text-right text-[#FAF7EF]">{primaryMuscle}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex shrink-0 items-center gap-1 text-[#B9A16A]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span>Rule</span>
            </dt>
            <dd className="truncate text-right text-[#C7D6BE]">{provenanceLabel}</dd>
          </div>
        </dl>
      </div>
    </div>
  );

  const letterFrontNode = (
    <div className="flex h-full flex-col justify-between border border-[#B9A16A]/45 bg-[#FAF7EF] p-4 text-[10px] text-[#242923]/80">
      <div>
        <p className="font-mono tracking-widest text-[#C96D61] uppercase">Therapy Dossier</p>
        <p className="font-editorial mt-2 text-sm font-bold text-[#10271D]">Posture Brief</p>
        <p className="mt-1 text-[11px] leading-snug">
          Pulling alignment cues &amp; safety notes for catalog entry{' '}
          <span className="font-mono text-[#10271D]">{poseSlug || sanskritName}</span>.
        </p>
      </div>
      <div className="border-t border-[#B9A16A]/30 pt-2 font-mono text-[10px] uppercase">
        Hold: {durationSeconds}s · {cameraView} view
      </div>
    </div>
  );

  const letterBackNode = folderOpen ? (
    <div className="flex h-full flex-col overflow-y-auto border border-[#B9A16A]/55 bg-[#FAF7EF] p-3.5 text-[11px] text-[#242923]">
      <div className="flex items-start justify-between gap-2 border-b border-[#B9A16A]/35 pb-2">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-widest text-[#C96D61] uppercase">
            Open Therapy Dossier
          </p>
          <h4 className="font-editorial truncate text-sm font-bold text-[#10271D]">
            {commonNameEn}
          </h4>
          <p className="font-tamil truncate text-[10px] text-[#242923]/70">{commonNameTa}</p>
        </div>
        <Badge surface="light" variant={difficulty === 'restorative' ? 'gold' : 'moss'}>
          {difficulty}
        </Badge>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px]">
        <div>
          <dt className="text-[#242923]/65 uppercase">Hold Duration</dt>
          <dd className="inline-flex items-center gap-1 font-mono font-semibold">
            <Clock className="h-3 w-3 text-[#8A9C79]" aria-hidden="true" />
            {durationSeconds}s
          </dd>
        </div>
        <div>
          <dt className="text-[#242923]/65 uppercase">Camera View</dt>
          <dd className="font-semibold capitalize">{cameraView}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[#242923]/65 uppercase">Intended Focus</dt>
          <dd className="font-semibold">{primaryMuscle}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[#242923]/65 uppercase">Rule Status</dt>
          <dd className="font-semibold text-[#183629]">{provenanceLabel}</dd>
        </div>
      </dl>

      {instructionsEn && (
        <div className="mt-2.5 rounded-md border border-[#8A9C79]/35 bg-white/70 p-2.5 text-[10px] leading-relaxed text-[#242923]">
          <p className="text-[9px] font-bold tracking-wider text-[#183629] uppercase">
            How to Practice
          </p>
          <p className="mt-1">{instructionsEn}</p>
          {instructionsTa && (
            <p className="font-tamil mt-1 text-[10px] text-[#242923]/75">{instructionsTa}</p>
          )}
          {breathingCueEn && (
            <p className="mt-1 border-t border-[#B9A16A]/25 pt-1 text-[10px] text-[#183629]">
              <strong>Breath:</strong> {breathingCueEn}
            </p>
          )}
        </div>
      )}

      <div className="mt-2 rounded-md border border-[#B9A16A]/35 bg-[#F3EBD8]/75 p-2.5 text-[10px] leading-relaxed text-[#242923]/85">
        {suitabilityNote}
      </div>

      <p className="mt-auto pt-2 text-right font-mono text-[9px] tracking-wider text-[#242923]/60 uppercase">
        {sanskritName}
      </p>
    </div>
  ) : (
    <div className="h-full w-full bg-[#FAF7EF]" aria-hidden="true" />
  );

  return (
    <article
      data-slot="confidential-folder"
      className={cn(
        'flex flex-col justify-between rounded-sm border p-3.5 transition-colors',
        isDark
          ? 'border-[#B9A16A]/45 bg-[#183629] text-[#FAF7EF] shadow-[0_14px_28px_-14px_rgba(10,18,13,0.65)] hover:border-[#B9A16A]'
          : 'border-[#B9A16A]/65 bg-[#F3EBD8] text-[#242923] shadow-[0_10px_24px_-12px_rgba(16,39,29,0.22)] hover:border-[#10271D]',
        className
      )}
    >
      <div className="flex justify-center">
        <ConfidentialFolder
          stage={false}
          width={296}
          height={412}
          paper="#FAF7EF"
          title={commonNameEn}
          subtitle={sanskritName}
          badge={`${durationSeconds}s`}
          open={folderOpen}
          onOpenChange={setFolderOpen}
          cover={coverNode}
          letterFront={letterFrontNode}
          letterBack={letterBackNode}
          className="w-full"
        />
      </div>

      <div
        className={cn(
          'mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3',
          isDark ? 'border-[#B9A16A]/25' : 'border-[#B9A16A]/35'
        )}
      >
        <Button
          variant="primary"
          size="sm"
          aria-expanded={folderOpen}
          onClick={() => setFolderOpen((prev) => !prev)}
          className="text-[11px] tracking-wider uppercase"
        >
          <span>{folderOpen ? 'CLOSE DETAILS' : 'CLICK FOR MORE DETAILS'}</span>
          {folderOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>

        {actions && <div className="flex items-center">{actions}</div>}
      </div>

      {footer && (
        <div
          className={cn(
            'mt-3 border-t pt-3',
            isDark ? 'border-[#B9A16A]/25' : 'border-[#B9A16A]/35'
          )}
        >
          {footer}
        </div>
      )}
    </article>
  );
}
