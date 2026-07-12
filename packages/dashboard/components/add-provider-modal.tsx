"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getProviderTypes, addProvider } from "@/lib/api";
import { X, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface ProviderType {
  id: string;
  name: string;
  defaultUrl: string;
}

interface AddProviderModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddProviderModal({ open, onClose, onSuccess }: AddProviderModalProps) {
  const [providerTypes, setProviderTypes] = useState<ProviderType[]>([]);
  const [selectedType, setSelectedType] = useState("anthropic");
  const [name, setName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const successTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(successTimeout.current), []);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setSelectedType("anthropic");
      setName("");
      setApiKey("");
      setApiUrl("");
      setError("");
      setSuccess("");
    }
  }, [open]);

  // Fetch provider types when modal opens
  useEffect(() => {
    if (!open) return;
    setLoadingTypes(true);
    getProviderTypes()
      .then((types) => {
        setProviderTypes(types);
        if (types.length > 0) {
          const first = types[0];
          setSelectedType(first.id);
          setApiUrl(first.defaultUrl);
        }
      })
      .catch((err) => {
        console.error("Failed to load provider types:", err);
        setError("Gagal memuat tipe provider");
      })
      .finally(() => setLoadingTypes(false));
  }, [open]);

  const handleTypeChange = (typeId: string) => {
    setSelectedType(typeId);
    const found = providerTypes.find((t) => t.id === typeId);
    if (found) {
      setApiUrl(found.defaultUrl);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Nama provider harus diisi");
      return;
    }
    if (!apiKey.trim()) {
      setError("API Key harus diisi");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await addProvider({
        name: name.trim(),
        type: selectedType,
        apiKey: apiKey.trim(),
        apiUrl: apiUrl.trim(),
      });
      setSuccess(`Provider "${name.trim()}" berhasil ditambahkan!`);
      successTimeout.current = setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambahkan provider"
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
          <h2 className="text-lg font-semibold text-text-primary">
            Add Provider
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
          id="add-provider-form"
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

          {/* Provider Type */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Provider Type
            </label>
            {loadingTypes ? (
              <div className="flex h-10 items-center gap-2 text-sm text-text-muted">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Loading types...
              </div>
            ) : (
              <select
                value={selectedType}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
              >
                {providerTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Anthropic Key"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
          </div>

          {/* API Key */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              API Key <span className="text-danger">*</span>
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-xxxxxxxxxxxx"
              className="w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            />
          </div>

          {/* API URL */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-primary">
              API URL
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="https://api.anthropic.com"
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
            form="add-provider-form"
            disabled={loading || !!success}
          >
            {loading ? (
              <>
                <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                Adding...
              </>
            ) : (
              "Add Provider"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
