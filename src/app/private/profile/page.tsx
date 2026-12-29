"use client";

import { useEffect } from "react";
import useGetUser from "./hooks/useGetUser";
import ChooseCurrency from "../choose-currency/ChooseCurrency";
import Resume from "../resume/Resume";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useBoot } from "@/app/components/BootScreen/BootScreen";
import FinanceEntrance from "@/app/components/FinanceEntrance/FinanceEntrance";

export default function ValidateUser() {
  const { currency, periodStartDay, loading: loadingGetUser, setDataSaved } = useGetUser();
  const { status } = useSession();
  const router = useRouter();
  const { covered, markProfileReady } = useBoot();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && !loadingGetUser) markProfileReady();
  }, [status, loadingGetUser, markProfileReady]);

  useEffect(() => {
    if (!currency) return;
    try {
      localStorage.setItem("userCurrency", currency);
      window.dispatchEvent(new Event("currency-changed"));
    } catch {
      // WhatsApp and other in-app browsers can block storage. The resume still opens.
    }
  }, [currency]);

  if (status !== "authenticated") return null;
  if (loadingGetUser) return covered ? null : <FinanceEntrance leaving={false} />;
  if (!currency) return <ChooseCurrency setDataSaved={setDataSaved} />;
  return <Resume periodStartDay={periodStartDay} />;
}
