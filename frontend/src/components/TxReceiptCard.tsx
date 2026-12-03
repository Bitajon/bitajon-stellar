import { useState, type ReactNode } from "react";
import { CheckCircle2, Copy, ExternalLink, Info } from "lucide-react";
import { toast } from "sonner";
import { explorer, shortAddress } from "../lib/format";
import { tr } from "../lib/i18n";

export interface ReceiptField {
  id?: string;
  label: string;
  humanHint?: string;
  value?: string | null;
  exactValue?: string | null;
  copyValue?: string;
  mono?: boolean;
  monospace?: boolean;
  referenceNote?: string;
}

export interface TxReceiptCardProps {
  title: string;
  subtitle?: string;
  txHash?: string | null;
  accountAddress?: string | null;
  contractAddress?: string | null;
  statusLabel?: string;
  statusBadge?: string;
  explorerUrl?: string | null;
  explorerLabel?: string;
  fields: ReceiptField[];
  footerNote?: string;
  children?: ReactNode;
}

export function TxReceiptCard({
  title,
  subtitle,
  txHash,
  accountAddress,
  contractAddress,
  statusLabel,
  statusBadge,
  explorerUrl,
  explorerLabel,
  fields,
  footerNote,
  children,
}: TxReceiptCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const explorerHref =
    explorerUrl ??
    (txHash
      ? explorer.tx(txHash)
      : accountAddress
        ? explorer.account(accountAddress)
        : contractAddress
          ? explorer.contract(contractAddress)
          : null);

  const badgeLabel =
    statusLabel ??
    statusBadge ??
    (txHash
      ? tr("Confirmada en Stellar", "Confirmed on Stellar")
      : tr("Verificación en Stellar", "Stellar verification"));

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(tr("Copiado al portapapeles", "Copied to clipboard"));
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      toast.error(
        tr(
          "No se pudo copiar. Copia el texto manualmente.",
          "Could not copy. Please copy the text manually.",
        ),
      );
    }
  }

  return (
    <section
      aria-label={title}
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-50 px-3 py-1 text-xs font-semibold text-leaf-700 ring-1 ring-leaf-200">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {badgeLabel}
          </span>
          <h3 className="font-display text-lg font-bold text-brand-900 sm:text-xl">
            {title}
          </h3>
          {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
        </div>

        {explorerHref && (
          <a
            href={explorerHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline !py-2 !px-3 text-xs"
          >
            {explorerLabel ??
              tr("Verificar en stellar.expert", "Verify on stellar.expert")}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <dl className="mt-4 divide-y divide-slate-100">
        {fields.map((f, index) => {
          const itemKey = f.id ?? `${f.label}-${index}`;
          const rawValue = f.value ?? f.exactValue;
          const displayValue =
            rawValue && rawValue.trim().length > 0
              ? rawValue
              : tr("No disponible", "Not available");
          const copyTarget =
            f.copyValue ??
            (rawValue && rawValue.trim().length > 0 ? rawValue : null);
          const isMono = Boolean(f.mono ?? f.monospace);

          return (
            <div key={itemKey} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {f.label}
                </dt>
                <dd className="flex min-w-0 items-center justify-end gap-2 text-right">
                  <span
                    className={`font-semibold text-brand-900 ${
                      isMono
                        ? "font-mono text-[11px] leading-snug break-all sm:text-xs"
                        : "text-sm"
                    }`}
                  >
                    {displayValue}
                  </span>
                  {copyTarget && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(itemKey, copyTarget)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                      title={tr("Copiar valor", "Copy value")}
                    >
                      <Copy className="h-3 w-3" />
                      {copiedKey === itemKey
                        ? tr("Copiado", "Copied")
                        : tr("Copiar", "Copy")}
                    </button>
                  )}
                </dd>
              </div>

              {f.humanHint && (
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {f.humanHint}
                </p>
              )}

              {f.referenceNote && (
                <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>{f.referenceNote}</span>
                </p>
              )}
            </div>
          );
        })}
      </dl>

      {txHash && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sand px-3.5 py-2.5 text-xs text-slate-600">
          <span>
            {tr("Hash de transacción Stellar:", "Stellar transaction hash:")}
          </span>
          <div className="flex items-center gap-2">
            <code className="font-mono text-brand-900">
              {shortAddress(txHash, 8)}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy("txHash", txHash)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-brand-700 hover:bg-white"
            >
              <Copy className="h-3 w-3" />
              {copiedKey === "txHash"
                ? tr("Copiado", "Copied")
                : tr("Copiar", "Copy")}
            </button>
          </div>
        </div>
      )}

      {!txHash && accountAddress && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sand px-3.5 py-2.5 text-xs text-slate-600">
          <span>
            {tr("Dirección de cuenta Stellar:", "Stellar account address:")}
          </span>
          <code className="font-mono text-brand-900">
            {shortAddress(accountAddress, 8)}
          </code>
        </div>
      )}

      {footerNote && (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          {footerNote}
        </p>
      )}

      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}
