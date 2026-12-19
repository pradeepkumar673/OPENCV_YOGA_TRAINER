import { useState } from 'react';
import { cn } from '../../lib/utils';

export interface PoseReferenceIllustrationProps {
  poseSlug: string;
  imageUrl?: string | null;
  title?: string;
  className?: string;
}

/**
 * Human yoga posture reference photograph for each pose in the SanaMotion library,
 * preferring the database-seeded `referenceImageUrl` with local/hero fallback.
 */
export function PoseReferenceIllustration({
  poseSlug,
  imageUrl,
  title,
  className = '',
}: PoseReferenceIllustrationProps) {
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const src =
    failedSlug === poseSlug
      ? '/images/hero_yoga_practitioner.jpg'
      : imageUrl || `/images/poses/${poseSlug}.jpg`;

  return (
    <div
      className={cn(
        'relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#B9A16A]/30 bg-[#10271D]',
        className
      )}
    >
      <img
        src={src}
        alt={title ? `${title} posture reference` : 'Yoga posture reference'}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSlug(poseSlug)}
        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#10271D]/55 to-transparent"
      />
    </div>
  );
}
