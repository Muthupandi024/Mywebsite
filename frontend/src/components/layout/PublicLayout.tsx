import React, { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useSettings } from "../../context/SettingsContext";
import { CustomCursor } from "../common/CustomCursor";
import { ParticleBackground } from "../common/ParticleBackground";
import { PortfolioChatbot } from "../common/PortfolioChatbot";
import { ScrollProgress } from "../common/ScrollProgress";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

export const PublicLayout: React.FC = () => {
  const location = useLocation();
  const reduce = useReducedMotion();
  const { reloadBundle } = useSettings();

  useEffect(() => {
    void reloadBundle();
  }, [reloadBundle]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col relative">
      <div aria-hidden="true" className="fixed inset-0 -z-20 cyber-grid opacity-70 pointer-events-none" />
      <ParticleBackground />
      <CustomCursor />
      <ScrollProgress />
      <Navbar />
      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <PortfolioChatbot />
    </div>
  );
};
