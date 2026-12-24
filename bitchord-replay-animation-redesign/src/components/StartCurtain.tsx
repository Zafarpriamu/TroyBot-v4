import { AnimatePresence, motion } from 'framer-motion';
import { Play } from 'lucide-react';

export function StartCurtain({ started, onStart }: { started: boolean; onStart: () => void }) {
  return (
    <AnimatePresence>
      {!started && (
        <motion.div
          className="curtain"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="curtain-brand"
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            BitChord &nbsp;·&nbsp; Replay 26
          </motion.div>
          <motion.div
            className="curtain-badge"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.16, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            ✦ V9 · Kinetic Edition
          </motion.div>
          <motion.h1
            initial={{ y: 26, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.22, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            365 Days
            <br />
            <span>One Take.</span>
          </motion.h1>
          <motion.p
            className="curtain-sub"
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            48,213 minutes rebuilt as one continuous 3D journey — spring physics, beat-locked choreography, custom editorial art, zero hard cuts.
          </motion.p>
          <motion.button
            className="play-big"
            onClick={onStart}
            aria-label="Play Replay 26"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.38, type: 'spring', stiffness: 260, damping: 18 }}
          >
            <Play size={38} fill="#111" strokeWidth={0} style={{ marginLeft: 6 }} />
          </motion.button>
          <motion.div
            className="curtain-hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.6 }}
          >
            Tap to start with audio · Space pauses · Drag to scrub
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
