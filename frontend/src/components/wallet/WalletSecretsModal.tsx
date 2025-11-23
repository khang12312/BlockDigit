"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Copy, Download, ShieldAlert, X } from "lucide-react";
import toast from "react-hot-toast";
import { WalletSecrets } from "@/lib/api/wallet";

interface WalletSecretsModalProps {
  open: boolean;
  secrets: WalletSecrets | null;
  onClose: () => void;
}

const formatMnemonic = (mnemonic?: string | null) => {
  if (!mnemonic) return [];
  return mnemonic.split(" ").map((word, index) => ({ index: index + 1, word }));
};

export function WalletSecretsModal({ open, secrets, onClose }: WalletSecretsModalProps) {
  const mnemonicWords = formatMnemonic(secrets?.mnemonic);

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard`);
    } catch (error) {
      console.error("Clipboard copy failed", error);
      toast.error("Failed to copy. Please try again.");
    }
  };

  const handleDownload = () => {
    if (!secrets) return;
    const payload = {
      address: secrets.address,
      privateKey: secrets.privateKey,
      mnemonic: secrets.mnemonic,
      generatedAt: new Date().toISOString(),
      network: secrets.network,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `blockdigit-wallet-secrets-${secrets.network}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Wallet backup downloaded");
  };

  return (
    <AnimatePresence>
      {open && secrets && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/80 backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="relative w-full max-w-3xl rounded-2xl bg-secondary-900 border border-secondary-700 shadow-2xl overflow-hidden"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="absolute right-4 top-4">
              <button
                onClick={onClose}
                className="rounded-full bg-secondary-800 p-2 text-secondary-300 hover:text-white transition"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-primary-500/10 p-3">
                  <ShieldAlert className="h-6 w-6 text-primary-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Secure Your Wallet Secrets</h2>
                  <p className="mt-1 text-secondary-300">
                    These credentials grant full control over your funds. Store them safely offline. We do not keep plaintext copies and cannot recover them for you.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-secondary-700 bg-secondary-800/60 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-secondary-200">Wallet Address</h3>
                    <button
                      className="text-xs uppercase tracking-wide text-primary-400 hover:text-primary-300"
                      onClick={() => handleCopy(secrets.address, "Address")}
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-2 break-all font-mono text-sm text-white">{secrets.address}</p>
                  <p className="mt-2 text-xs text-secondary-400">Network: {secrets.network.toUpperCase()}</p>
                </div>

                <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-red-200">Private Key</h3>
                    <button
                      className="text-xs uppercase tracking-wide text-red-300 hover:text-red-200"
                      onClick={() => handleCopy(secrets.privateKey, "Private key")}
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-2 break-all font-mono text-sm text-red-100">{secrets.privateKey}</p>
                  <p className="mt-2 text-xs text-red-300">Never share this key. Anyone with access can drain your wallet.</p>
                </div>
              </div>

              {mnemonicWords.length > 0 && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-amber-200">Seed Phrase</h3>
                    <button
                      className="text-xs uppercase tracking-wide text-amber-300 hover:text-amber-200"
                      onClick={() => handleCopy(secrets.mnemonic || "", "Seed phrase")}
                    >
                      Copy
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {mnemonicWords.map(({ index, word }) => (
                      <div
                        key={`${index}-${word}`}
                        className="rounded-lg bg-secondary-900/70 px-3 py-2 text-sm font-medium text-white flex items-center gap-2"
                      >
                        <span className="text-xs text-secondary-400 font-semibold">{index.toString().padStart(2, "0")}</span>
                        <span>{word}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-amber-300">
                    Store this phrase securely offline. It can be used to regenerate your wallet across supported wallets.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  onClick={handleDownload}
                  className="flex items-center justify-center gap-2 rounded-xl border border-primary-500/60 bg-primary-500/10 px-5 py-3 text-sm font-semibold text-primary-200 hover:bg-primary-500/20"
                >
                  <Download className="h-4 w-4" />
                  Download encrypted backup
                </button>
                <div className="text-xs text-secondary-400">
                  Tips: Save multiple offline backups. Consider using a password manager or hardware wallet for long-term storage.
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default WalletSecretsModal;
