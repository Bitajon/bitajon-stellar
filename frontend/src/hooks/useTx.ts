import { useState } from "react";
import { toast } from "sonner";
import { useRefreshAll } from "./queries";
import { friendlyError } from "../lib/errors";
import { explorer } from "../lib/format";
import { tr } from "../lib/i18n";
import type { MessageSigner } from "../lib/offchain";
import type { Signer, TxResult } from "../lib/stellar";
import { useWallet } from "../lib/wallet";

type Messages = { loading: string; success: string };

/**
 * Ejecuta una transacción firmada con la wallet o la cuenta de correo mostrando el progreso al usuario,
 * y refresca los datos al terminar.
 */
export function useTx() {
  const { address, signTransaction, signMessage } = useWallet();
  const refreshAll = useRefreshAll();
  const [pending, setPending] = useState(false);

  async function run<T>(
    fn: (signer: Signer & MessageSigner) => Promise<TxResult<T>>,
    msgs: Messages,
    opts: { campaignId?: bigint } = {},
  ): Promise<TxResult<T> | null> {
    if (!address) {
      toast.error(
        tr(
          "Conecta tu wallet o entra con tu correo para continuar.",
          "Connect your wallet or sign in with email to continue.",
        ),
      );
      return null;
    }

    setPending(true);
    const id = toast.loading(msgs.loading, {
      description: tr(
        "Revisa tu wallet o sesión para firmar la operación.",
        "Check your wallet or session to sign the transaction.",
      ),
    });

    try {
      const res = await fn({ address, signTransaction, signMessage });
      toast.success(msgs.success, {
        id,
        description: res.hash
          ? tr(
              "Transacción confirmada en Stellar.",
              "Transaction confirmed on Stellar.",
            )
          : undefined,
        action: res.hash
          ? {
              label: tr("Ver en stellar.expert", "View on stellar.expert"),
              onClick: () =>
                window.open(explorer.tx(res.hash), "_blank", "noopener,noreferrer"),
            }
          : undefined,
      });
      await refreshAll(opts.campaignId);
      return res;
    } catch (err) {
      console.error(err);
      toast.error(friendlyError(err), { id, description: undefined });
      return null;
    } finally {
      setPending(false);
    }
  }

  return { run, pending };
}