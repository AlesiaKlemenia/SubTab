import React, { useState } from "react";
import { X, Lock, Send, Loader2, Check } from "lucide-react";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: string;
    description: string;
    attachDump: boolean;
  }) => Promise<boolean>;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState("bug");
  const [description, setDescription] = useState("");
  const [attachDump, setAttachDump] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMsg("Please enter a description.");
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const result = await onSubmit({ type, description, attachDump });
      if (result) {
        setSuccess(true);
        setDescription("");
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 2000);
      } else {
        setErrorMsg("Failed to send report. Please check configuration.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm select-none p-4">
      <div className="w-full max-w-xl bg-surface border border-outline-variant shadow-2xl rounded overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface">
              Support &amp; Rules Suggestion
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Contribute to CueSub Precision Editorial v2.4
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors p-1 hover:bg-surface-container-high rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-error-container/20 border border-error/50 text-error rounded text-body-sm">
              {errorMsg}
            </div>
          )}

          {/* Issue Type */}
          <div className="space-y-2">
            <label className="block font-label-caps text-label-caps text-on-surface-variant uppercase">
              Issue Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md py-2.5 px-3 rounded focus:ring-0 focus:border-primary cursor-pointer focus:outline-none"
            >
              <option value="bug">Bug Report</option>
              <option value="rule">New Rule Suggestion</option>
              <option value="format">New Format Request</option>
            </select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="block font-label-caps text-label-caps text-on-surface-variant uppercase">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="w-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md p-3 rounded focus:ring-0 focus:border-primary resize-none placeholder:text-outline focus:outline-none"
              placeholder="Provide details about the rule logic or bug encountered..."
              rows={5}
            ></textarea>
          </div>

          {/* Toggle Section */}
          <div className="flex items-start justify-between gap-4 p-4 bg-surface-container-low border border-outline-variant rounded">
            <div className="space-y-1 text-left">
              <p className="font-body-md text-body-md text-on-surface font-semibold">
                Attach Diagnostics Dump
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
                Includes active file stats, loaded rules, and system details.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer mt-1">
              <input
                type="checkbox"
                checked={attachDump}
                onChange={(e) => setAttachDump(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          {/* Footer / Submit */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <Lock size={14} />
              <span className="font-mono-sm text-mono-sm">Secure Transfer</span>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-outline-variant font-label-caps text-label-caps hover:bg-surface-container-high transition-colors rounded hover:text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || success}
                className={`flex items-center gap-2 px-6 py-2 font-label-caps text-label-caps rounded transition-all shadow-sm ${
                  success
                    ? "bg-emerald-600 text-white shadow-emerald-500/10 cursor-default"
                    : "bg-primary text-on-primary hover:opacity-90 active:scale-95 disabled:opacity-55"
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : success ? (
                  <>
                    <Check size={14} />
                    <span>Sent!</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>Send to Telegram</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
