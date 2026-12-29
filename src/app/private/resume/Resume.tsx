"use client";

import { useEffect, useState } from "react";
import useAccounts from "../accounts/hooks/useAccounts";
import useExpenses from "./hooks/useExpenses";
import { monthNames } from "@/app/utils/months";
import useIncomes from "./hooks/useIncomes";
import { CircleHelp, ChevronLeft, ChevronRight } from "lucide-react";
import dynamic from "next/dynamic";
import Tour from "./utils/steps-tour";
import WrapperTable from "./components/TableTransactions/WrapperTable";
import RegisterSalaryModal from "./components/Modals/RegisterSalary";
import useSalary from "./hooks/useSalary";
import { formatCurrency } from "./utils/formatPrice";
import AiAdvice from "./components/AiAdvice/AiAdvice";
import ReviewBanner from "./components/ReviewBanner";
import NewsWelcomeBanner from "./components/NewsWelcomeBanner";
import VisualizerSavingGoals from "../saving-goals/components/visualizer-resume";
import { todayBogota } from "@/lib/fixed-expenses/dates";
import {
  formatPeriodRange,
  isDateInPeriod,
  normalizePeriodStartDay,
  periodContaining,
  periodForAnchor,
  shiftPeriod,
} from "@/lib/period";

const BentoInformation = dynamic(
  () => import("./components/BentoInformation/BentoInformation"),
  { ssr: false },
);

const focus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function Resume() {
  const { data: accounts, loading: loadingAccounts, setData: setAccounts } = useAccounts();
  const { expenses, loading: loadingExpenses, setExpenses, deleteExpense } = useExpenses();
  const [periodStartDay, setPeriodStartDay] = useState(1);
  const { salary, loading: loadingSalary, setRefetching } = useSalary(periodStartDay);
  const { data: incomes, deleteIncome, setData: setIncomes } = useIncomes();
  const [mesActual, setMesActual] = useState(() => new Date().getMonth());
  const [anioActual, setAnioActual] = useState(() => new Date().getFullYear());
  const [tour, setTour] = useState(false);

  const monthName = monthNames[mesActual];
  const isCustomPeriod = periodStartDay !== 1;
  const activePeriod = isCustomPeriod
    ? periodForAnchor(anioActual, mesActual + 1, periodStartDay)
    : null;

  useEffect(() => {
    let cancelled = false;
    async function loadPeriodDay() {
      try {
        const response = await fetch("/api/get-user");
        const data = await response.json();
        const day = response.ok ? normalizePeriodStartDay(data.period_start_day) : 1;
        if (cancelled) return;
        setPeriodStartDay(day);
        if (day !== 1) {
          const containing = periodContaining(todayBogota(), day);
          setMesActual(containing.anchorMonth - 1);
          setAnioActual(containing.anchorYear);
        }
      } catch {
        if (!cancelled) setPeriodStartDay(1);
      }
    }
    loadPeriodDay();
    return () => {
      cancelled = true;
    };
  }, []);

  const transactions = [
    ...(Array.isArray(expenses) ? expenses : []),
    ...(Array.isArray(incomes) ? incomes : []),
  ];

  const transactionsFilterForDate = transactions
    .filter((gasto) => {
      if (typeof gasto.date_register !== "string") return false;
      if (!isCustomPeriod) {
        const [year, month] = gasto.date_register.split("-");
        return parseInt(year) === anioActual && parseInt(month) - 1 === mesActual;
      }
      if (!activePeriod) return false;
      return isDateInPeriod(gasto.date_register, activePeriod.start, activePeriod.end);
    })
    .sort((a, b) => {
      const left = String(a.date_register).slice(0, 10);
      const right = String(b.date_register).slice(0, 10);
      return right.localeCompare(left);
    });

  const cambiarMes = (direccion: "anterior" | "siguiente") => {
    if (!isCustomPeriod) {
      setMesActual((prevMes) => {
        if (direccion === "anterior") {
          return prevMes === 0 ? 11 : prevMes - 1;
        }
        return prevMes === 11 ? 0 : prevMes + 1;
      });
      if (mesActual === 0 && direccion === "anterior") {
        setAnioActual((prevAnio) => prevAnio - 1);
      } else if (mesActual === 11 && direccion === "siguiente") {
        setAnioActual((prevAnio) => prevAnio + 1);
      }
      return;
    }

    const next = shiftPeriod(anioActual, mesActual + 1, periodStartDay, direccion);
    setAnioActual(next.anchorYear);
    setMesActual(next.anchorMonth - 1);
  };

  const periodLabel = !isCustomPeriod
    ? `${monthName} ${anioActual}`
    : activePeriod
      ? formatPeriodRange(activePeriod.start, activePeriod.end)
      : `${monthName} ${anioActual}`;

  const prevLabel = isCustomPeriod ? "Periodo anterior" : "Mes anterior";
  const nextLabel = isCustomPeriod ? "Periodo siguiente" : "Mes siguiente";
  const adviceLabel = !isCustomPeriod
    ? monthName
    : activePeriod
      ? formatPeriodRange(activePeriod.start, activePeriod.end)
      : monthName;

  const periodControls = (
    <div className="flex shrink-0 items-center">
      <button
        type="button"
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] lg:min-h-[38px] lg:min-w-0 ${focus}`}
        title={prevLabel}
        aria-label={prevLabel}
        onClick={() => cambiarMes("anterior")}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="max-w-[200px] truncate px-3 text-center text-[13px] font-semibold tabular-nums text-[#f5f2f6] sm:max-w-none">
        {periodLabel}
      </span>
      <button
        type="button"
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] lg:min-h-[38px] lg:min-w-0 ${focus}`}
        title={nextLabel}
        aria-label={nextLabel}
        onClick={() => cambiarMes("siguiente")}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <>
      <section className="flex w-full flex-col gap-[20px]">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[30px] font-bold leading-[1.12] tracking-[-0.03em] text-[#f5f2f6] lg:text-[36px]">
                  {isCustomPeriod ? "Tu balance" : `Balance de ${monthName}`}
                </h1>
                <button
                  type="button"
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#b7b0bc] transition-colors hover:bg-[#2e2e2e] hover:text-[#f5f2f6] lg:min-h-[34px] lg:min-w-0 ${focus}`}
                  onClick={() => setTour(true)}
                  aria-label="Iniciar tour guiado del resumen"
                >
                  <CircleHelp className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {loadingSalary ? (
                <div className="mt-2 flex flex-col space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded-md bg-[#242424]" />
                  <div className="h-3 w-32 animate-pulse rounded-md bg-[#242424]" />
                </div>
              ) : !salary?.salary_net_monthly ? (
                <div className="mt-2">
                  <RegisterSalaryModal setRefetching={setRefetching} />
                </div>
              ) : (
                <p className="mt-2 text-[14px] font-medium tabular-nums text-[#b7b0bc]">
                  Salario acumulado: {formatCurrency(salary.salary_accumulated)}
                </p>
              )}
            </div>

            <div className="hidden lg:block">{periodControls}</div>
          </div>

          <div className={`flex lg:hidden ${isCustomPeriod ? "justify-center" : "justify-between"}`}>
            {periodControls}
          </div>
        </div>

        <ReviewBanner />
        <NewsWelcomeBanner />

        <div className="grid grid-cols-1 items-start gap-[20px] lg:grid-cols-[minmax(0,1fr)_332px]">
          <div className="contents min-w-0 lg:flex lg:flex-col lg:gap-[20px]">
            <div className="order-1 min-w-0 lg:order-none">
              <BentoInformation
                expenses={transactionsFilterForDate}
                accounts={accounts}
                setIncomes={setIncomes}
                setAccounts={setAccounts}
                loadingAccounts={loadingAccounts}
                setExpenses={setExpenses}
                periodStartDay={periodStartDay}
              />
            </div>
            <div className="order-3 min-w-0 lg:order-none">
              <WrapperTable
                transactionsFilterForDate={transactionsFilterForDate}
                loadingExpenses={loadingExpenses}
                monthCurrent={mesActual}
                deleteIncome={deleteIncome}
                setAccounts={setAccounts}
                accounts={accounts}
                deleteExpense={deleteExpense}
              />
            </div>
          </div>

          <div className="contents min-w-0 lg:flex lg:flex-col lg:gap-[20px]">
            <div className="order-2 min-w-0 lg:order-none">
              <VisualizerSavingGoals />
            </div>
            <div className="order-4 min-w-0 lg:order-none">
              <AiAdvice
                transactions={transactionsFilterForDate}
                monthName={adviceLabel}
                isCustomPeriod={isCustomPeriod}
              />
            </div>
          </div>
        </div>
      </section>
      <Tour runTour={tour} />
    </>
  );
}
