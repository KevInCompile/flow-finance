'use client'

import { useEffect, useState } from "react";
import TableTransactions from "./TableTransactions";
import SkeletonTable from "@/app/loaders/SkeletonTable";
import { Search, X } from "lucide-react";

interface WrapperTableProps {
  loadingExpenses: boolean;
  transactionsFilterForDate: any[];
  setAccounts: any;
  accounts: any[];
  deleteExpense: any;
  monthCurrent: any;
  deleteIncome: any;
}

export default function WrapperTable({ transactionsFilterForDate, loadingExpenses, monthCurrent, deleteIncome, deleteExpense, setAccounts, accounts }: WrapperTableProps) {
  const [isDataAgruped, setIsDataAgruped] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredTransactions = transactionsFilterForDate.filter(
    (transaction) => {
      if (searchTerm === "") return true;
      if (isDataAgruped) {
        return (
          transaction?.categoryname
            ?.toLowerCase()
            ?.includes(searchTerm.toLowerCase()) ?? false
        );
      }
      return (
        transaction?.description
          ?.toLowerCase()
          ?.includes(searchTerm.toLowerCase()) ?? false
      );
    },
  );

  const handleAgruped = (e: any) => {
    const value = e.target.checked;
    window.localStorage.setItem("isAgruped", value);
    setIsDataAgruped(value);
  };

  const toggleSearch = () => {
    setIsSearching(!isSearching);
    if (isSearching) {
      setSearchTerm("");
    }
  };

  useEffect(() => {
    const local = window.localStorage.getItem("isAgruped") as string;
    if (local === "true") return setIsDataAgruped(true);
    return setIsDataAgruped(false);
  }, []);

  return (
    <div className="overflow-hidden rounded-[12px] border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-row items-center gap-3">
            <h2 className="text-base font-semibold text-foreground">Transacciones</h2>
            <div className="flex shrink-0 items-center gap-2">
              <label className="switch" title="Agrupadas">
                <input
                  type="checkbox"
                  id="toggle-switch"
                  onChange={handleAgruped}
                  checked={isDataAgruped}
                  aria-label="Agrupadas"
                />
                <span className="slider"></span>
              </label>
              <span className="text-xs text-muted-foreground">Agrupadas</span>
            </div>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Tu historial de transacciones</p>
        </div>
        {isSearching ? (
          <div className="flex w-full basis-full items-center gap-2 sm:w-auto sm:basis-auto">
            <input
              type="text"
              placeholder={
                isDataAgruped
                  ? "Buscar categoría"
                  : "Buscar descripción"
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-md border border-input bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-48 sm:flex-none"
              autoFocus
            />
            <button
              type="button"
              className="flex shrink-0 min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-secondary"
              onClick={toggleSearch}
              aria-label="Cerrar búsqueda"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="flex shrink-0 min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary"
            onClick={toggleSearch}
            aria-label="Buscar"
          >
            <Search className="h-4 w-4" />
          </button>
        )}
      </div>
      {loadingExpenses ? (
        <SkeletonTable />
      ) : (
        <TableTransactions
          data={filteredTransactions}
          monthCurrent={monthCurrent}
          isAgruped={isDataAgruped}
          deleteIncome={deleteIncome}
          setAccounts={setAccounts}
          accounts={accounts}
          deleteExpense={deleteExpense}
        />
      )}
    </div>
  )
}
