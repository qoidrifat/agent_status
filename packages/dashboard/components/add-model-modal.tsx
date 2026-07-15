"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getProviders, addModel } from "@/lib/api";
import { X, Loader2, CheckCircle2, AlertCircle, Cpu } from "lucide-react";

interface Provider {
  id: string;
  name: string;
  type: string;
  status: string;
}

interface AddModelModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddModelModal({ open, onClose, onSuccess }: AddModelModalProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [name, setName] = useState("");
  const [inputCost, setInputCost] = useState("");
  const [outputCost, setOutputCost] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const successTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(successTimeout.current), []);

  useEffect(() => {
    if (open) {
      setSelectedProvider("");
      setName("");
      setInputCost("");
      setOutputCost("");
      setError("");
      setSuccess("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoadingProviders(true);
    getProviders()
      .then((data) => {
        const mapped = data.map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type,
          status: p.status,
        }));
        setProviders(mapped);
        if (mapped.length > 0) {
          setSelectedProvider(mapped[0].id);
        }
      })
      .catch((err) => {
        console.error("Failed to load providers:", err);
        setError("Failed to load provider list");
      })
      .finally(() => setLoadingProviders(false));
  }, [open]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Model name is required");
      return;
    }
    if (!selectedProvider) {
      setError("Provider must be selected");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const parsedInputCost = inputCost.trim() !== '' ? parseFloat(inputCost) : undefined;
      const parsedOutputCost = outputCost.trim() !== '' ? parseFloat(outputCost) : undefined;

      await addModel({
        name: name.trim(),
        providerId: selectedProvider,
        inputCost: parsedInputCost !== undefined && !isNaN(parsedInputCost) ? parsedInputCost : undefined,
        outputCost: parsedOutputCost !== undefined && !isNaN(parsedOutputCost) ? parsedOutputCost : undefined,
      });
      setSuccess(`Model "${name.trim()}" added to provider successfully!`);
      successTimeout.current = setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add model"
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-xl border border-border-subtle bg-slate-card shadow-xl animate-in fade-in zoom-in-95 duration-200 motion-reduce:animate-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <Cpu aria-hidden="true" className="h-5 w-5 text-accent-primary" />
            Add Model
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-text-muted transition-colors duration-150 hover:bg-slate-dark hover:text-text-primary"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form
          id="add-model-form"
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

          {/* Provider */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Provider <span className="text-danger">*</span>
            </label>
            {loadingProviders ? (
              <div className="flex h-10 items-center gap-2 text-sm text-text-muted">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Loading providers...
              </div>
            ) : (
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.type})
                  </option>
                ))}
                {providers.length === 0 && (
                  <option value="" disabled>
                    No providers available
                  </option>
                )}
              </select>
            )}
          </div>

          {/* Model Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Model Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Claude Opus 4.5"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
            <p className="text-xs text-text-muted">
              Model ID will be auto-generated from the name (e.g. <code>anthropic-claude-opus-4-5</code>)
            </p>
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
              placeholder="e.g. 0.000003"
              step="any"
              min="0"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
            <p className="text-xs text-text-muted">
              Price per input token. Example: Claude Opus 4 = $0.000015
            </p>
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
              placeholder="e.g. 0.000075"
              step="any"
              min="0"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
            <p className="text-xs text-text-muted">
              Price per output token. Example: Claude Opus 4 = $0.000075
            </p>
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
            form="add-model-form"
            disabled={loading || !!success}
          >
            {loading ? (
              <>
                <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                Adding...
              </>
            ) : (
              "Add Model"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
