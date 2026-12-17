import type { ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const reducedMotion = usePrefersReducedMotion();
  const isTest = import.meta.env.MODE === 'test';

  return (
    <MotionConfig reducedMotion="user">
      {reducedMotion || isTest ? (
        <>{children}</>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      )}
    </MotionConfig>
  );
}
