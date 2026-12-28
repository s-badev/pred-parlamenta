import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { GATE_TEXT, GATE_TITLE } from "@/data/texts";
import { confirmAge, useAgeConfirmed } from "@/lib/age-gate";

import { AppShell } from "./AppShell";
import { Dialog } from "./Dialog";
import { Loading } from "./states";

/**
 * Входът 18+ се показва върху страницата, на която си, и след потвърждение оставаш на нея:
 * споделен линк към отговор не се губи. Преди потвърждение се вижда само началната.
 */
export function AgeGate({ children }: { children: ReactNode }) {
  const confirmed = useAgeConfirmed();
  const isWelcome = useLocation({ select: ({ pathname }) => pathname === "/" });

  return (
    <>
      {confirmed || isWelcome ? (
        children
      ) : (
        <AppShell>
          <div className="wrap w-full py-10">
            <Loading />
          </div>
        </AppShell>
      )}
      {confirmed === false ? (
        <Dialog labelledBy="gate-title" dismissible={false} onClose={() => {}}>
          <h2 id="gate-title" className="text-[clamp(40px,8vw,60px)]">
            {GATE_TITLE}
          </h2>
          <p>{GATE_TEXT}</p>
          <div>
            <button type="button" className="btn btn-primary" onClick={confirmAge}>
              Имам 18 години, влизам
            </button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
