import React from "react";
import * as Icons from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const DynamicIcon: React.FC<{ name?: string | null; className?: string }> = ({
  name,
  className = "w-5 h-5",
}) => {
  const iconMap = Icons as unknown as Record<string, LucideIcon>;
  const IconComp = (name && iconMap[name]) || Icons.Code2;
  return <IconComp className={className} />;
};
