import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { UploadCloud } from "lucide-react";
import { SubtitleFile, SubtitleItem, ValidationRulesConfig, SubtitleStatus } from "./types";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { SubtitleEditor } from "./components/SubtitleEditor";
import { SubtitleTable } from "./components/SubtitleTable";
import { ContactModal } from "./components/ContactModal";
import { RulesSettingsModal } from "./components/RulesSettingsModal";
import { parseSRT, parseVTT, parseASS } from "./utils/subtitleParsers";
import { calculateStatus, stripCurlyTags, hasSignKeyword, isUppercase, hasCurlyTags } from "./utils/validation";

// Recalculates status for all items when rules config changes
const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map(item => {
    // Built-in rule (Red / confirmed_sign) always applies and overrides
    const builtInViolated = hasSignKeyword(item.style) || hasSignKeyword(item.actor);
    if (builtInViolated) {
      return { ...item, status: "confirmed_sign" };
    }
    
    // Preserve manual 'ignored' state
    if (item.status === "ignored") {
      return item;
    }

    // Preserve manual 'confirmed_sign' check if it was checked manually
    // (i.e. status is confirmed_sign but doesn't violate built-in rules)
    if (item.status === "confirmed_sign" && !builtInViolated) {
      return item;
    }

    // Check optional rules
    let newStatus: SubtitleStatus = "normal";
    if (config.uppercaseOnly && isUppercase(item.content)) {
      newStatus = "suspected";
    } else if (config.containsTags && hasCurlyTags(item.content)) {
      newStatus = "suspected";
    }
    
    return { ...item, status: newStatus };
  });
};

function App() {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<"utf-8" | "windows-1251">("utf-8");
  const [darkMode, setDarkMode] = useState(true);

  // Validation Rules Configuration
  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
  });

  // Modal Toggles
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [fileErrorMsg, setFileErrorMsg] = useState("");

  const dropZoneRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync active theme class on <html> element
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // Retrieve active file and active selected item
  const activeFile = files.find(f => f.id === activeFileId) || null;
  const activeItem = activeFile?.items.find(i => i.id === selectedItemId) || null;

  // Prepopulated style names for the active ASS file
  const availableStyles = useMemo(() => {
    if (!activeFile) return [];
    const styles = activeFile.items.map(i => i.style).filter(Boolean);
    return Array.from(new Set(styles));
  }, [activeFile]);

  const isAssFile = activeFile?.name.toLowerCase().endsWith(".ass") || false;

  // Re-run validation across all files when config changes
  useEffect(() => {
    setFiles(prevFiles =>
      prevFiles.map(file => ({
        ...file,
        items: revalidateItems(file.items, validationConfig),
      }))
    );
  }, [validationConfig]);

  // Ingests file files
  const handleUploadFiles = useCallback((fileList: FileList) => {
    setFileErrorMsg("");
    Array.from(fileList).forEach(file => {
      const fileName = file.name;
      const extension = fileName.substring(fileName.lastIndexOf(".")).toLowerCase();

      if (![".srt", ".vtt", ".ass"].includes(extension)) {
        setFileErrorMsg(
          `Формат ${extension} не поддерживается. Пожалуйста, используйте файлы .srt, .vtt или .ass`
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          let parsedItems: SubtitleItem[] = [];

          if (extension === ".srt") {
            parsedItems = parseSRT(content);
          } else if (extension === ".vtt") {
            parsedItems = parseVTT(content);
          } else if (extension === ".ass") {
            parsedItems = parseASS(content);
          }

          // Initial status calculation based on rules
          const validatedItems = parsedItems.map(item => ({
            ...item,
            status: calculateStatus(item, validationConfig),
          }));

          const newFile: SubtitleFile = {
            id: Math.random().toString(36).substring(2, 9),
            name: fileName,
            items: validatedItems,
            encoding,
          };

          setFiles(prev => {
            const updated = [...prev, newFile];
            return updated;
          });
          setActiveFileId(newFile.id);
          setSelectedItemId(null);
        } catch (err) {
          console.error("Error reading file contents:", err);
          setFileErrorMsg(`Ошибка чтения файла ${fileName}`);
        }
      };

      reader.readAsText(file, encoding);
    });
  }, [encoding, validationConfig]);

  // Delete loaded file
  const handleDeleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (activeFileId === id) {
      setActiveFileId(null);
      setSelectedItemId(null);
    }
  };

  // Switch between loaded files
  const handleSwitchFile = (id: string) => {
    setActiveFileId(id);
    setSelectedItemId(null);
  };

  // Row selection handler
  const handleSelectRow = (item: SubtitleItem) => {
    setSelectedItemId(item.id);
  };

  // Toggles row checked status (checkbox action)
  const handleToggleStatus = useCallback((id: string) => {
    if (!activeFileId) return;
    setFiles(prevFiles =>
      prevFiles.map(file => {
        if (file.id !== activeFileId) return file;
        return {
          ...file,
          items: file.items.map(item => {
            if (item.id !== id) return item;
            
            let newStatus: SubtitleStatus;
            if (item.status === "suspected" || item.status === "confirmed_sign") {
              newStatus = "ignored";
            } else {
              // Becomes confirmed
              newStatus = "confirmed_sign";
            }
            return { ...item, status: newStatus };
          }),
        };
      })
    );
  }, [activeFileId]);

  // Explicit action Confirm Sign (Yellow -> Red)
  const handleConfirmRow = useCallback((id: string) => {
    if (!activeFileId) return;
    setFiles(prevFiles =>
      prevFiles.map(file => {
        if (file.id !== activeFileId) return file;
        return {
          ...file,
          items: file.items.map(item => {
            if (item.id !== id) return item;
            if (item.status === "suspected") {
              return { ...item, status: "confirmed_sign" };
            }
            return item;
          }),
        };
      })
    );
  }, [activeFileId]);

  // Explicit action Dismiss/Ignore Warning
  const handleIgnoreRow = useCallback((id: string) => {
    if (!activeFileId) return;
    setFiles(prevFiles =>
      prevFiles.map(file => {
        if (file.id !== activeFileId) return file;
        return {
          ...file,
          items: file.items.map(item => {
            if (item.id !== id) return item;
            return { ...item, status: "ignored" };
          }),
        };
      })
    );
  }, [activeFileId]);

  // Save changes from SubtitleEditor
  const handleSaveEditor = useCallback((updatedItem: SubtitleItem) => {
    if (!activeFileId) return;
    setFiles(prevFiles =>
      prevFiles.map(file => {
        if (file.id !== activeFileId) return file;
        return {
          ...file,
          items: file.items.map(item => {
            if (item.id !== updatedItem.id) return item;

            // Recalculate status from rules because content/style/actor changed
            const freshStatus = calculateStatus(updatedItem, validationConfig);
            return { ...updatedItem, status: freshStatus };
          }),
        };
      })
    );
  }, [activeFileId, validationConfig]);

  // Fast tag clearance via hotkey
  const handleClearSelectedTags = useCallback(() => {
    if (!activeItem || !activeFileId) return;
    const cleanedText = stripCurlyTags(activeItem.content);
    handleSaveEditor({
      ...activeItem,
      content: cleanedText,
    });
  }, [activeItem, activeFileId, handleSaveEditor]);

  // Export to VTT (checked lines excluded, normal/ignored included)
  const handleExport = useCallback(() => {
    if (!activeFile) return;

    // Filter out checked lines (confirmed_sign, suspected)
    const exportItems = activeFile.items.filter(
      item => item.status === "normal" || item.status === "ignored"
    );

    // Format into WebVTT syntax
    let vttText = "WEBVTT\n\n";
    exportItems.forEach((item, index) => {
      vttText += `${index + 1}\n`;
      vttText += `${item.startTime} --> ${item.endTime}\n`;
      vttText += `${item.content}\n\n`;
    });

    const blob = new Blob([vttText], { type: "text/vtt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    // Strip original extension and replace with .vtt
    const baseName = activeFile.name.substring(0, activeFile.name.lastIndexOf("."));
    link.setAttribute("download", `${baseName}_exported.vtt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [activeFile]);

  // Handle Telegram form submission
  const handleSubmitFeedback = async (data: {
    type: string;
    description: string;
    attachDump: boolean;
  }): Promise<boolean> => {
    try {
      let diagnosticDump = "";
      if (data.attachDump) {
        const payload = {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          activeFile: activeFile ? {
            name: activeFile.name,
            linesCount: activeFile.items.length,
            errorCount: activeFile.items.filter(i => i.status === "confirmed_sign").length,
            warningCount: activeFile.items.filter(i => i.status === "suspected").length,
          } : null,
          rulesConfig: validationConfig,
          filesLoaded: files.map(f => ({ name: f.name, size: f.items.length })),
          timestamp: new Date().toISOString(),
        };
        diagnosticDump = JSON.stringify(payload, null, 2);
      }

      const botToken = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
      const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID;

      const messageText = `🔔 *CueSub Feedback Report*\n*Type:* ${data.type.toUpperCase()}\n*Description:* ${data.description}\n\n${
        data.attachDump ? `*Diagnostics Dump:*\n\`\`\`json\n${diagnosticDump}\n\`\`\`` : ""
      }`;

      // 1. Try production-grade proxy endpoint first
      try {
        const response = await fetch("/api/support", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: data.type,
            description: data.description,
            diagnosticDump: data.attachDump ? diagnosticDump : null,
          }),
        });
        if (response.ok) return true;
      } catch (err) {
        console.warn("Proxy endpoint unavailable, falling back to direct API.", err);
      }

      // 2. Fallback to direct client-side Telegram API if variables exist
      if (botToken && chatId) {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
            parse_mode: "Markdown",
          }),
        });
        return response.ok;
      }

      console.error("No Telegram Bot credentials configured");
      return false;
    } catch (err) {
      console.error("Error submitting support form:", err);
      return false;
    }
  };

  // Keyboard navigation & hotkeys (ArrowUp/Down, Space, Enter, Ctrl+Shift+T, Ctrl+E, Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Save (Ctrl+S / Cmd+S)
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (activeItem) {
          // If inputs are currently active, they are synced on submit/blur but we force save
          const textInput = document.activeElement as HTMLInputElement;
          if (textInput && textInput.tagName === "INPUT") {
            textInput.blur(); // Triggers blur which updates state
          }
          // The SubtitleEditor saves internal state. To make Ctrl+S save from everywhere,
          // it's best to trigger the save action.
          console.info("Saving item via Ctrl+S");
        }
        return;
      }

      // 2. Fast Export (Ctrl+E / Cmd+E)
      if ((e.ctrlKey || e.metaKey) && e.key === "e") {
        e.preventDefault();
        handleExport();
        return;
      }

      // 3. Clear Tags (Ctrl+Shift+T / Cmd+Shift+T)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toUpperCase() === "T") {
        e.preventDefault();
        handleClearSelectedTags();
        return;
      }

      // Skip table navigation if the user is typing inside input or textarea
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }

      if (!activeFile || activeFile.items.length === 0) return;

      const itemsList = activeFile.items;
      const currentIndex = itemsList.findIndex(item => item.id === selectedItemId);

      // 4. Navigate Up (ArrowUp)
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentIndex > 0) {
          setSelectedItemId(itemsList[currentIndex - 1].id);
        } else if (currentIndex === -1) {
          setSelectedItemId(itemsList[0].id);
        }
      }

      // 5. Navigate Down (ArrowDown)
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentIndex < itemsList.length - 1) {
          setSelectedItemId(itemsList[currentIndex + 1].id);
        } else if (currentIndex === -1) {
          setSelectedItemId(itemsList[0].id);
        }
      }

      // 6. Toggle Checkbox (Space)
      if (e.key === " ") {
        e.preventDefault();
        if (selectedItemId) {
          handleToggleStatus(selectedItemId);
        }
      }

      // 7. Confirm Sign Warning (Enter)
      if (e.key === "Enter") {
        e.preventDefault();
        if (selectedItemId) {
          const item = itemsList.find(i => i.id === selectedItemId);
          if (item?.status === "suspected") {
            handleConfirmRow(selectedItemId);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    activeFile,
    selectedItemId,
    activeItem,
    handleExport,
    handleClearSelectedTags,
    handleConfirmRow,
    handleToggleStatus,
  ]);

  // Drag & drop micro-interactions
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    dropZoneRef.current?.classList.add("drag-active");
  };

  const handleDragLeave = () => {
    dropZoneRef.current?.classList.remove("drag-active");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dropZoneRef.current?.classList.remove("drag-active");
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background text-on-background font-body-md select-none">
      {/* Top Navbar */}
      <Header
        activeFileName={activeFile ? activeFile.name : null}
        items={activeFile ? activeFile.items : []}
        onExport={handleExport}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode(prev => !prev)}
      />

      {files.length === 0 ? (
        /* File Ingestion View */
        <main className="flex-1 w-full pt-12 flex flex-col items-center justify-center px-container-padding">
          <div className="w-full max-w-3xl flex flex-col items-center">
            {fileErrorMsg && (
              <div className="w-full p-4 mb-6 bg-error-container/20 border border-error/40 text-error rounded text-body-sm font-semibold">
                {fileErrorMsg}
              </div>
            )}

            <div
              ref={dropZoneRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-[21/9] border-2 border-dashed border-outline-variant bg-surface-container-low rounded-xl flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group hover:border-primary/50 relative overflow-hidden"
            >
              {/* Subtle grid background */}
              <div
                className="absolute inset-0 opacity-[0.03] pointer-events-none"
                style={{
                  backgroundImage: "radial-gradient(#bec6e0 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              ></div>
              <div className="bg-surface-container-high w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform text-primary">
                <UploadCloud size={30} />
              </div>
              <div className="text-center z-10">
                <h2 className="font-headline-md text-headline-md text-on-surface mb-1">
                  Drag &amp; Drop Subtitles
                </h2>
                <p className="text-on-surface-variant font-body-sm text-body-sm">
                  Drop your{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">.ASS</span>
                  ,{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">.SRT</span>
                  , or{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">.VTT</span>{" "}
                  files here.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <span className="text-outline font-label-caps text-label-caps uppercase tracking-widest text-[10px]">
                    Encoding:
                  </span>
                  <select
                    value={encoding}
                    onChange={(e) => {
                      e.stopPropagation();
                      setEncoding(e.target.value as "utf-8" | "windows-1251");
                    }}
                    className="bg-surface-container border border-outline-variant text-on-surface text-[11px] font-mono-sm px-1.5 py-0.5 rounded cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="utf-8">UTF-8</option>
                    <option value="windows-1251">CP-1251</option>
                  </select>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".ass,.srt,.vtt"
                multiple
                onChange={(e) => e.target.files && handleUploadFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Quick Helper Banner */}
            <div className="w-full mt-8 flex justify-between items-center text-on-surface-variant border-t border-outline-variant/30 pt-4 font-mono-sm text-[11px]">
              <span>CueSub Precision Editorial v2.4</span>
              <div className="flex gap-4">
                <span>Arrow Keys: Navigate</span>
                <span>Space: Toggle Selection</span>
                <span>Enter: Confirm Warning</span>
                <span>Ctrl+E: Export</span>
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* Workspace Layout */
        <div className="flex-1 flex pt-12 pb-8 overflow-hidden">
          {/* Sidebar */}
          <Sidebar
            files={files}
            activeFileId={activeFileId}
            onSwitchFile={handleSwitchFile}
            onUploadFiles={handleUploadFiles}
            onDeleteFile={handleDeleteFile}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenSupport={() => setSupportOpen(true)}
            encoding={encoding}
            onEncodingChange={setEncoding}
          />

          {/* Main workspace canvas */}
          <main className="ml-sidebar-width flex-1 flex flex-col overflow-hidden h-full">
            <SubtitleEditor
              item={activeItem}
              onSave={handleSaveEditor}
              availableStyles={availableStyles}
              isAssFile={isAssFile}
            />
            {activeFile && (
              <SubtitleTable
                items={activeFile.items}
                selectedId={selectedItemId}
                onSelectRow={handleSelectRow}
                onToggleStatus={handleToggleStatus}
                onConfirmRow={handleConfirmRow}
                onIgnoreRow={handleIgnoreRow}
                isAssFile={isAssFile}
              />
            )}
          </main>
        </div>
      )}

      {/* Footer Status Bar */}
      <footer className="fixed bottom-0 left-0 w-full h-8 flex items-center px-container-padding justify-between z-50 bg-surface-container-lowest text-on-surface-variant border-t border-outline-variant select-none">
        <div className="flex items-center gap-6">
          <span className="font-label-caps text-label-caps uppercase opacity-60 text-[10px]">
            CueSub Precision Editorial v2.4
          </span>
          {files.length > 0 && (
            <div className="hidden md:flex items-center gap-4 text-mono-sm font-mono-sm text-[11px]">
              <span className="flex items-center gap-1">
                <span className="bg-surface-variant px-1 rounded text-[10px]">↑↓ Keys</span> Navigate
              </span>
              <span className="flex items-center gap-1">
                <span className="bg-surface-variant px-1 rounded text-[10px]">Space</span> Toggle Tag
              </span>
              <span className="flex items-center gap-1">
                <span className="bg-surface-variant px-1 rounded text-[10px]">Enter</span> Confirm Sign
              </span>
              <span className="flex items-center gap-1">
                <span className="bg-surface-variant px-1 rounded text-[10px]">Ctrl+Shift+T</span> Clear Tags
              </span>
              <span className="flex items-center gap-1">
                <span className="bg-surface-variant px-1 rounded text-[10px]">Ctrl+E</span> Fast Export
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4 font-mono-sm text-mono-sm text-[11px]">
          <span>FPS: 23.976</span>
          <div className="h-3 w-px bg-outline-variant"></div>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> SYSTEM READY
          </span>
        </div>
      </footer>

      {/* Support Feedback Modal */}
      <ContactModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        onSubmit={handleSubmitFeedback}
      />

      {/* Validation Rules Settings Modal */}
      <RulesSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={validationConfig}
        onChangeConfig={setValidationConfig}
      />
    </div>
  );
}

export default App;
