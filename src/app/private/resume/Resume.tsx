"use client";

import { useEffect, useState } from "react";
import useAccounts from "../accounts/hooks/useAccounts";
import useExpenses from "./hooks/useExpenses";
import { monthNames } from "@/app/utils/months";
import BackIcon from "./assets/back";
import NextIcon from "./assets/nextIcon";
import useIncomes from "./hooks/useIncomes";
import { Button } from "@/components/ui/button";
import { CircleHelp } from "lucide-react";
import dynamic from "next/dynamic";
import Tour from "./utils/steps-tour";
import WrapperTable from "./components/TableTransactions/WrapperTable";
import RegisterSalaryModal from "./components/Modals/RegisterSalary";
import useSalary from "./hooks/useSalary";
import { formatCurrency } from "./utils/formatPrice";
import AiAdvice from "./components/AiAdvice/AiAdvice";

const BentoInformation = dynamic(
  () => import("./components/BentoInformation/BentoInformation"),
  { ssr: false },
);

export default function Resume() {
  const { data: accounts, loading: loadingAccounts, setData: setAccounts } = useAccounts();
  const { expenses, loading: loadingExpenses, setExpenses, deleteExpense } = useExpenses();
  const { salary, loading: loadingSalary, setRefetching } = useSalary()
  const { data: incomes, deleteIncome, setData: setIncomes } = useIncomes();
  const [mesActual, setMesActual] = useState(0);
  const [anioActual, setAnioActual] = useState(new Date().getFullYear());
  const [tour, setTour] = useState(false);

  const currentDate = new Date();
  const monthName = monthNames[mesActual];

  useEffect(() => {
    setMesActual(currentDate.getMonth());
  }, []);

  const transactions = [...(Array.isArray(expenses) ? expenses : []), ...(Array.isArray(incomes) ? incomes : [])];

  const transactionsFilterForDate = transactions
    .filter((gasto) => {
      if (typeof gasto.date_register !== "string") return false;
      const [year, month] = gasto.date_register.split("-");
      return parseInt(year) === anioActual && parseInt(month) - 1 === mesActual;
    })
    .sort((a, b) => new Date(b.date_register).getTime() - new Date(a.date_register).getTime());

  const cambiarMes = (direccion: string) => {
    setMesActual((prevMes) => {
      if (direccion === "anterior") {
        return prevMes === 0 ? 11 : prevMes - 1;
      } else {
        return prevMes === 11 ? 0 : prevMes + 1;
      }
    });
    if (mesActual === 0 && direccion === "anterior") {
      setAnioActual((prevAnio) => prevAnio - 1);
    } else if (mesActual === 11 && direccion === "siguiente") {
      setAnioActual((prevAnio) => prevAnio + 1);
    }
  };

  return (
    <>
      <section className="mt-5 w-full px-5 md:w-full md:px-10">
        <div className="mb-2 p-4 md:p-6">
          <div className="flex items-start justify-between gap-4 md:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-3">
                <h1 className="animate-fade-in text-lg font-semibold text-foreground md:text-2xl">
                  Balance de {monthName}
                </h1>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 min-h-[44px] min-w-[44px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  onClick={() => setTour(true)}
                  aria-label="Iniciar tour"
                >
                  <CircleHelp className="h-4 w-4" />
                </Button>
              </div>

              {loadingSalary ? (
                <div className="flex flex-col space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded-md bg-secondary" />
                  <div className="h-3 w-32 animate-pulse rounded-md bg-secondary" />
                </div>
              ) : !salary?.salary_net_monthly ? (
                <RegisterSalaryModal setRefetching={setRefetching} />
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">Salario acumulado:</span>
                  <span className="font-medium tabular-nums text-[#4ade80]">
                    {formatCurrency(salary.salary_accumulated)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border transition-colors hover:border-brand-bright hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Mes anterior"
                aria-label="Mes anterior"
                onClick={() => cambiarMes("anterior")}
              >
                <BackIcon />
              </button>
              <button
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border transition-colors hover:border-brand-bright hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Mes siguiente"
                aria-label="Mes siguiente"
                onClick={() => cambiarMes("siguiente")}
              >
                <NextIcon />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-14">
          <BentoInformation
            expenses={transactionsFilterForDate}
            accounts={accounts}
            setIncomes={setIncomes}
            setAccounts={setAccounts}
            loadingAccounts={loadingAccounts}
            setExpenses={setExpenses}
          />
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
        <AiAdvice transactions={transactionsFilterForDate} monthName={monthName} />
      </section>
      <Tour runTour={tour} />
    </>
  );
}
