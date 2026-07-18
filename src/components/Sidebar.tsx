import React, { useRef } from "react";
import { Plus, FileText, Settings, HelpCircle, Trash2 } from "lucide-react";
import { SubtitleFile } from "../types";

interface SidebarProps {
  files: SubtitleFile[];
  activeFileId: string | null;
  onSwitchFile: (id: string) => void;
  onUploadFiles: (fileList: FileList) => void;
  onDeleteFile: (id: string) => void;
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  encoding: "utf-8" | "windows-1251";
  onEncodingChange: (enc: "utf-8" | "windows-1251") => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  files,
  activeFileId,
  onSwitchFile,
  onUploadFiles,
  onDeleteFile,
  onOpenSettings,
  onOpenSupport,
  encoding,
  onEncodingChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <aside className="fixed left-0 top-12 bottom-8 w-sidebar-width bg-surface-container-low border-r border-outline-variant flex flex-col z-40 select-none">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-outline-variant">
        <div className="flex justify-between items-center mb-1">
          <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">
            Project Session
          </span>
          <span className="font-mono-sm text-mono-sm text-primary">v2.4</span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant opacity-70">
          {files.length} {files.length === 1 ? "File" : "Files"} Active
        </p>
      </div>

      {/* File Ingestion Toolbar */}
      <div className="p-3 border-b border-outline-variant flex flex-col gap-2">
        <button
          onClick={handleUploadClick}
          className="w-full flex items-center justify-between px-3 py-2 bg-primary text-on-primary font-bold rounded hover:opacity-90 transition-all text-body-sm"
        >
          <span className="font-label-caps text-label-caps uppercase tracking-wider">New File</span>
          <Plus size={16} />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".ass,.srt,.vtt"
          multiple
          className="hidden"
        />

        {/* Encoding Selector */}
        <div className="flex items-center justify-between text-body-sm px-1 mt-1">
          <span className="text-on-surface-variant text-[11px] font-label-caps">Encoding:</span>
          <select
            value={encoding}
            onChange={(e) => onEncodingChange(e.target.value as "utf-8" | "windows-1251")}
            className="bg-surface-container-lowest border border-outline-variant text-on-surface text-[12px] font-mono-sm px-1.5 py-0.5 rounded focus:ring-0 focus:outline-none cursor-pointer"
          >
            <option value="utf-8">UTF-8</option>
            <option value="windows-1251">CP-1251</option>
          </select>
        </div>
      </div>

      {/* Files List */}
      <nav className="flex-1 overflow-y-auto py-2">
        {files.length === 0 ? (
          <div className="px-4 py-8 text-center text-on-surface-variant opacity-50 font-body-sm">
            No files imported.
          </div>
        ) : (
          <div className="px-2 space-y-1">
            {files.map((file) => {
              const isActive = file.id === activeFileId;
              return (
                <div
                  key={file.id}
                  className={`group flex items-center justify-between rounded px-3 py-2 transition-all ${
                    isActive
                      ? "bg-surface-variant text-primary font-bold border-l-2 border-primary translate-x-1"
                      : "text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
                  }`}
                  onClick={() => onSwitchFile(file.id)}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText size={16} className={isActive ? "text-primary" : "text-outline"} />
                    <span className="font-label-caps text-label-caps truncate text-left">
                      {file.name}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-on-surface-variant hover:text-error transition-all rounded hover:bg-surface-container-lowest"
                    title="Remove file"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {/* Sidebar Footer */}
      <div className="mt-auto border-t border-outline-variant p-2 bg-surface-container-lowest flex gap-1">
        <button
          onClick={onOpenSettings}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-on-surface-variant hover:text-primary transition-colors text-body-sm hover:bg-surface-container-high rounded"
        >
          <Settings size={16} />
          <span className="font-label-caps text-label-caps">Settings</span>
        </button>
        <button
          onClick={onOpenSupport}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-on-surface-variant hover:text-primary transition-colors text-body-sm hover:bg-surface-container-high rounded"
        >
          <HelpCircle size={16} />
          <span className="font-label-caps text-label-caps">Support</span>
        </button>
      </div>
    </aside>
  );
};
