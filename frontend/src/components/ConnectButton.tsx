import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  Droplets,
  ExternalLink,
  LogIn,
  LogOut,
  Mail,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { IS_TESTNET } from "../config";
import { useBalance, useRefreshAll } from "../hooks/queries";
import { useFiatValue } from "../lib/currency";
import { friendlyError } from "../lib/errors";
import { explorer, formatToken, shortAddress } from "../lib/format";
import { tr } from "../lib/i18n";
import { fundWithFriendbot, useWallet } from "../lib/wallet";
import { TxReceiptCard, type ReceiptField } from "./TxReceiptCard";
import { CopyButton, Spinner } from "./ui";

/** Entrar con correo (Blux). */
export function EmailLoginButton({ full = false }: { full?: boolean }) {
  const { loginWithEmail, connecting } = useWallet();
  return (
    <button
      type="button"
      className={`btn-primary ${full ? "w-full" : ""}`}
      disabled={connecting}
      onClick={async () => {
        try {
          await loginWithEmail();
        } catch (e) {
          toast.error(friendlyError(e));
        }
      }}
    >
      {connecting ? <Spinner className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
      {tr("Entrar con correo", "Continue with email")}
    </button>
  );
}

export function ConnectButton({ full = false }: { full?: boolean }) {
  const {
    address,
    mode,
    email,
    connecting,
    disconnect,
    isAdmin,
    openAuth,
  } = useWallet();

  const balance = useBalance(address);
  const toFiat = useFiatValue();
  const refreshAll = useRefreshAll();
  const [open, setOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [funding, setFunding] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!address) {
    return (
      <button
        type="button"
        className={`btn-navy whitespace-nowrap ${full ? "w-full" : ""}`}
        disabled={connecting}
        onClick={openAuth}
      >
        {connecting ? (
          <Spinner className="h-4 w-4" />
        ) : (
          <LogIn className="h-4 w-4" />
        )}
        {tr("Iniciar sesión", "Sign in")}
      </button>
    );
  }

  const notFunded = balance.data === null;
  const fiat = balance.data ? toFiat(balance.data) : null;

  const balanceValue = balance.isLoading
    ? null
    : notFunded
      ? tr("Sin fondos en red", "No funds on network")
      : formatToken(balance.data ?? 0n, 2);

  const accountFields: ReceiptField[] = [
    {
      id: "native-balance",
      label: tr("Saldo nativo", "Native balance"),
      humanHint: tr(
        "Saldo disponible en la red Stellar para comisiones y operaciones.",
        "Available balance on the Stellar network for fees and transactions.",
      ),
      value: balanceValue,
      referenceNote: fiat
        ? tr(
            `Equivalencia referencial: ${fiat}. Los valores en COP/USD son referenciales.`,
            `Reference equivalent: ${fiat}. COP/USD values are for reference only.`,
          )
        : tr(
            "Los valores en COP/USD son referenciales.",
            "COP/USD values are for reference only.",
          ),
    },
    {
      id: "public-address",
      label: tr("Dirección pública", "Public address"),
      humanHint: tr(
        "Identificador público de tu cuenta o wallet en Stellar para auditar saldos y movimientos.",
        "Public identifier of your account or wallet on Stellar to audit balances and activity.",
      ),
      value: address,
      mono: true,
    },
  ];

  async function fund() {
    if (!address) return;
    setFunding(true);
    try {
      await fundWithFriendbot(address);
      toast.success(
        tr(
          "Listo: tu cuenta tiene XLM de prueba.",
          "Done: your account has test XLM.",
        ),
      );
      await refreshAll();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setFunding(false);
    }
  }

  const detailModal =
    detailOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/50 px-3 py-6 backdrop-blur-sm sm:px-6"
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!funding) setDetailOpen(false);
            }}
          >
            <div className="flex min-h-full items-start justify-center sm:items-center">
              <div
                className="animate-rise my-auto max-h-[calc(100vh-3rem)] w-full max-w-lg space-y-2.5 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xl sm:p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-white pb-1">
                  <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    {mode === "email"
                      ? tr("Cuenta con correo", "Email account")
                      : tr("Wallet conectada", "Connected wallet")}
                    {isAdmin ? " · Admin" : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDetailOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={tr("Cerrar", "Close")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <TxReceiptCard
                  title={tr("Detalle de cuenta", "Account details")}
                  subtitle={
                    mode === "email" && email
                      ? email
                      : tr(
                          "Consulta tu saldo real y abre tu dirección en stellar.expert sin alterar los datos de la red.",
                          "Check your live balance and open your address on stellar.expert without altering network data.",
                        )
                  }
                  accountAddress={address}
                  statusLabel={tr("Cuenta activa", "Active account")}
                  fields={accountFields}
                />

                {IS_TESTNET && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={fund}
                      disabled={funding}
                      className="btn-primary !py-2 text-sm"
                    >
                      {funding ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <Droplets className="h-4 w-4" />
                      )}
                      {tr("Obtener XLM de prueba", "Get test XLM")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`btn-outline !py-2 !pr-3 !pl-2 ${
          full ? "w-full justify-between" : ""
        }`}
        aria-expanded={open}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-leaf-500 text-[0.65rem] font-bold text-white">
          {mode === "email" ? (
            <Mail className="h-3.5 w-3.5" />
          ) : (
            address.slice(1, 3)
          )}
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="max-w-36 truncate text-xs font-semibold">
            {mode === "email" && email ? (
              email
            ) : (
              <span className="font-mono">{shortAddress(address)}</span>
            )}
          </span>
          <span className="text-[0.7rem] font-medium text-slate-500">
            {balance.isLoading
              ? "…"
              : notFunded
                ? tr("Sin fondos", "No funds")
                : formatToken(balance.data ?? 0n, 1)}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="animate-rise absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-lift">
          <div className="rounded-xl bg-sand p-3">
            <p className="text-xs font-semibold text-slate-500">
              {mode === "email"
                ? tr("Cuenta con correo", "Email account")
                : tr("Wallet conectada", "Connected wallet")}{" "}
              {isAdmin && "· Admin"}
            </p>
            {mode === "email" && email && (
              <p className="mt-1 truncate text-sm font-semibold text-brand-900">
                {email}
              </p>
            )}
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="break-all font-mono text-xs text-brand-900">
                {shortAddress(address, 8)}
              </span>
              <CopyButton value={address} />
            </div>
            {fiat && (
              <p className="mt-1 text-sm font-semibold text-brand-900">
                {fiat}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setDetailOpen(true);
              }}
              className="mt-2 text-xs font-semibold text-brand-700 hover:underline"
            >
              {tr("Ver detalle de cuenta", "View account details")}
            </button>
          </div>

          {IS_TESTNET && (
            <button
              type="button"
              onClick={fund}
              disabled={funding}
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-leaf-50 disabled:opacity-60"
            >
              {funding ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <Droplets className="h-4 w-4 text-leaf-600" />
              )}
              <span>
                <span className="block font-semibold text-brand-900">
                  {tr("Obtener XLM de prueba", "Get test XLM")}
                </span>
                <span className="block text-xs text-slate-500">
                  {notFunded
                    ? tr("Activa tu cuenta en testnet", "Activate your testnet account")
                    : tr("Friendbot de testnet", "Testnet Friendbot")}
                </span>
              </span>
            </button>
          )}

          <a
            href={explorer.account(address)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4 text-slate-500" />
            {tr("Ver en stellar.expert", "View on stellar.expert")}
          </a>

          <button
            type="button"
            onClick={() => {
              disconnect();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            {mode === "email"
              ? tr("Cerrar sesión", "Sign out")
              : tr("Desconectar", "Disconnect")}
          </button>
        </div>
      )}

      {detailModal}
    </div>
  );
}
