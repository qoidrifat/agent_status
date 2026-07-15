"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { updateModel } from "@/lib/api";
import { X, Loader2, CheckCircle2, AlertCircle, Edit3 } from "lucide-react";

interface EditModelModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  model: {
    id: string;
    name: string;
    inputCost?: number;
    outputCost?: number;
  } | null;
}

export function EditModelModal({ open, onClose, onSuccess, model }: EditModelModalProps) {
  const [name, setName] = useState("");
  const [inputCost, setInputCost] = useState("");
  const [outputCost, setOutputCost] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const successTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(successTimeout.current), []);

  useEffect(() => {
    if (open && model) {
      setName(model.name);
      setInputCost(model.inputCost != null ? String(model.inputCost) : "");
      setOutputCost(model.outputCost != null ? String(model.outputCost) : "");
      setError("");
      setSuccess("");
    }
  }, [open, model]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Model name is required");
      return;
    }
    if (!model) return;

    setLoading(true);
    setError("");

    try {
      const parsedInputCost = inputCost.trim() !== '' ? parseFloat(inputCost) : undefined;
      const parsedOutputCost = outputCost.trim() !== '' ? parseFloat(outputCost) : undefined;

      await updateModel({
        id: model.id,
        name: name.trim(),
        inputCost: parsedInputCost !== undefined && !isNaN(parsedInputCost) ? parsedInputCost : undefined,
        outputCost: parsedOutputCost !== undefined && !isNaN(parsedOutputCost) ? parsedOutputCost : undefined,
      });
      setSuccess(`Model "${name.trim()}" updated successfully!`);
      successTimeout.current = setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update model"
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open || !model) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-lg rounded-xl border border-border-subtle bg-slate-card shadow-xl animate-in fade-in zoom-in-95 duration-200 motion-reduce:animate-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <Edit3 aria-hidden="true" className="h-5 w-5 text-accent-primary" />
            Edit Model
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-text-muted transition-colors duration-150 hover:bg-slate-dark hover:text-text-primary"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form
          id="edit-model-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="space-y-5 px-6 py-5"
        >
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger-bg/10 p-3 text-sm text-danger">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2.5 rounded-lg border border-success/20 bg-success-bg/10 p-3 text-sm text-success">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Model Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
          </div>

          {/* Input Cost */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Input Cost (per token)
            </label>
            <input
              type="number"
              value={inputCost}
              onChange={(e) => setInputCost(e.target.value)}
              step="any"
              min="0"
              placeholder="e.g. 0.000003"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
          </div>

          {/* Output Cost */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Output Cost (per token)
            </label>
            <input
              type="number"
              value={outputCost}
              onChange={(e) => setOutputCost(e.target.value)}
              step="any"
              min="0"
              placeholder="e.g. 0.000075"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border-subtle px-6 py-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="edit-model-form"
            disabled={loading || !!success}
          >
            {loading ? (
              <>
                <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
