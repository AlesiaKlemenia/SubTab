import React from "react";
import { Download, Sun, Moon } from "lucide-react";
import { SubtitleItem } from "../types";

interface HeaderProps {
  activeFileName: string | null;
  items: SubtitleItem[];
  onExport: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeFileName,
  items,
  onExport,
  darkMode,
  onToggleTheme,
}) => {
  // Compute stats
  const total = items.length;
  const confirmed = items.filter(item => item.status === "confirmed_sign").length;
  const suspected = items.filter(item => item.status === "suspected").length;
  const ignored = items.filter(item => item.status === "ignored").length;

  return (
    <header className="bg-surface text-primary border-b border-outline-variant flex justify-between items-center h-12 px-container-padding w-full z-50 fixed top-0 left-0 select-none">
      <div className="flex items-center gap-4">
        <span className="font-headline-lg text-headline-lg font-bold tracking-tighter text-primary">
          CueSub
        </span>
        <div className="h-4 w-px bg-outline-variant"></div>
        <div className="text-body-md font-body-md text-on-surface truncate max-w-xs md:max-w-md">
          {activeFileName ? activeFileName : "No File Loaded"}
        </div>

        {total > 0 && (
          <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-sm pl-2">
            <span className="text-on-surface-variant opacity-60">STATS:</span>
            <span className="bg-surface-container-high px-1.5 py-0.5 rounded text-on-surface">
              Total: {total}
            </span>
            <span className="bg-error-container/30 border border-error/20 px-1.5 py-0.5 rounded text-error font-bold">
              Signs: {confirmed}
            </span>
            <span className="bg-on-tertiary-fixed-variant/20 border border-tertiary/20 px-1.5 py-0.5 rounded text-tertiary font-bold">
              Suspected: {suspected}
            </span>
            <span className="bg-surface-container px-1.5 py-0.5 rounded text-on-surface-variant opacity-50">
              Ignored: {ignored}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {total > 0 && (
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary text-on-primary font-bold rounded hover:opacity-95 transition-all text-body-sm shadow-sm"
          >
            <span>Export .VTT</span>
            <Download size={14} />
          </button>
        )}
        <button
          onClick={onToggleTheme}
          className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors rounded"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
};
