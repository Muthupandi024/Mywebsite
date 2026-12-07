import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useSettings } from "../../context/SettingsContext";

export const CustomCursor: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const { bundle } = useSettings();
  const [visible, setVisible] = useState(false);

  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const springX = useSpring(cursorX, { damping: 28, stiffness: 320 });
  const springY = useSpring(cursorY, { damping: 28, stiffness: 320 });

  const enabled = (bundle?.settings?.show_custom_cursor ?? true) && !shouldReduceMotion;

  useEffect(() => {
    if (!enabled) return;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) return;

    const onMove = (e: MouseEvent) => {
      cursorX.set(e.clientX - 16);
      cursorY.set(e.clientY - 16);
      setVisible(true);
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled, cursorX, cursorY]);

  if (!enabled || !visible) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: springX, y: springY }}
      className="fixed top-0 left-0 z-[90] w-8 h-8 rounded-full border border-electric-400/60 bg-electric-500/10 pointer-events-none hidden lg:block mix-blend-screen"
    />
  );
};
