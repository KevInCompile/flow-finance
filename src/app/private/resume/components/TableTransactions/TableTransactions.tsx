import DeleteConfirmation from "@/app/components/DeleteConfirmation/DeleteConfirmation";
import { FormatDate } from "@/app/utils/FormatDate";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger} from "@/components/ui/dialog";
import { formatCurrency } from "../../utils/formatPrice";
import { DataAgruped } from "../../models/ExpensesIncomesModel";
import { Transactions } from "./models";
import { handleDeleteTransaction } from "../function/handleDeleteTransaction";

function TypeBadge({ type }: { type: string }) {
  if (type === "expense") {
    return (
      <span className="inline-flex rounded-md bg-[#2b2021] px-2 py-1 text-center text-xs font-medium text-[#f87171]">
        Gasto
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-md bg-[#1d2821] px-2 py-1 text-center text-xs font-medium text-[#4ade80]">
      Ingreso
    </span>
  );
}

export default function TableTransactions(props: Transactions) {
  const gastosAgrupados = props.data.reduce((acc: DataAgruped[], gasto: any) => {
    const gastoExistente = acc.find(
      (g) => g.categoryname === gasto.categoryname,
    );
    if (gastoExistente) {
      gastoExistente.value =
        parseFloat(gastoExistente.value.toString()) + parseFloat(gasto.value);
      gastoExistente.details?.push(gasto);
    } else {
      acc.push({ ...gasto, value: parseFloat(gasto.value), details: [gasto] });
    }
    return acc;
  }, []).sort((a: any, b: any) => b.value - a.value);

  const totalMoney = (type: string) => {
    return props.data.filter((item: any) => type === 'expense' ? item.type === 'expense' : item.type !== 'expense')
    .reduce((acc: any, item: any) => acc + parseFloat(item.value), 0);
  }

  const monthRows = (items: DataAgruped[]) =>
    items.filter((item) => {
      if (typeof item.date_register !== 'string') return false
      const [year, month, day] = item.date_register.split('-').map(Number);
      const dateExpense = new Date(year, month - 1, day);
      return props.monthCurrent === dateExpense.getMonth();
    });

  const groupedRows = monthRows(gastosAgrupados);
  const flatRows = monthRows([...props.data].sort((a, b) => b.value - a.value));

  return (
    <>
      <header className="mt-1 hidden grid-cols-3 gap-4 border-b border-border px-5 pb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid md:grid-cols-4">
        {props.isAgruped ? (
          <>
            <span>Categoría</span>
            <span>Tipo</span>
            <span className="md:col-span-2">Monto</span>
          </>
        ) : (
          <>
            <span>Nombre</span>
            <span>Tipo</span>
            <span className="hidden md:block">Fecha</span>
            <span>Monto</span>
          </>
        )}
      </header>

      <div className="movimientos max-w-full overflow-x-hidden overflow-y-auto">
        {props.isAgruped
          ? groupedRows.map((item: DataAgruped) => (
              <div
                className="listTable border-b border-border-subtle last:border-b-0"
                key={item.id}
              >
                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60 md:grid-cols-4 md:gap-4 md:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <div
                          className="h-3.5 w-3.5 shrink-0 rounded"
                          style={{ background: item?.color ?? '#fff' }}
                        />
                        <span className="truncate text-sm text-foreground">
                          {item?.type === "expense"
                            ? item?.categoryname
                            : "Ingresos"}
                        </span>
                      </div>
                      <div className="hidden md:block">
                        <TypeBadge type={item?.type === "expense" ? "expense" : "income"} />
                      </div>
                      <div className="flex flex-col items-end gap-1 md:col-span-2 md:flex-row md:items-center md:justify-between">
                        <span className="md:hidden">
                          <TypeBadge type={item?.type === "expense" ? "expense" : "income"} />
                        </span>
                        <span className="text-sm font-medium tabular-nums text-primary">
                          {formatCurrency(item?.value)}
                        </span>
                      </div>
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>
                        Detalles de {item.categoryname ?? "Ingresos"}
                      </DialogTitle>
                      <DialogDescription>
                        Total: {formatCurrency(item?.value)}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                      {item?.details?.map((detalle) => (
                        <div
                          key={detalle.id}
                          className="flex items-center justify-between gap-3 border-b border-border-subtle pb-2 last:border-0"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 font-medium text-foreground">
                              <span className="truncate">
                                {detalle.description ?? detalle.type_income}
                              </span>
                              <DeleteConfirmation
                                deleteItem={() =>
                                  handleDeleteTransaction(
                                    detalle?.id,
                                    detalle.value,
                                    detalle.account_id,
                                    detalle?.type_income!,
                                    props
                                  )
                                }
                                message={`Deseas eliminar ${detalle.description ?? detalle.type_income}?`}
                              />
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {FormatDate(detalle.date_register)}
                            </div>
                          </div>
                          <div className="shrink-0 font-medium tabular-nums text-primary">
                            {formatCurrency(detalle?.value)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            ))
          : flatRows.map((item: DataAgruped) => (
              <div
                className="border-b border-border-subtle last:border-b-0"
                key={item.id}
              >
                <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-4 md:gap-4 md:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">
                      {item?.type === "expense"
                        ? item?.categoryname
                        : item?.type_income}
                    </p>
                    {item?.description ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="hidden md:block">
                    <TypeBadge type={item?.type === "expense" ? "expense" : "income"} />
                  </div>
                  <span className="hidden text-sm text-muted-foreground md:block">
                    {item?.date_register}
                  </span>
                  <div className="flex flex-col items-end gap-1">
                    <span className="md:hidden">
                      <TypeBadge type={item?.type === "expense" ? "expense" : "income"} />
                    </span>
                    <span className="text-sm font-medium tabular-nums text-primary">
                      {formatCurrency(item?.value)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

        <div className="grid grid-cols-1 gap-2 border-t border-border px-4 py-4 text-sm sm:grid-cols-2 sm:px-5">
          <div>
            <span className="text-muted-foreground">Ingresos: </span>
            <span className="tabular-nums text-[#4ade80]">
              {formatCurrency(totalMoney('incomes'))}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Gastos: </span>
            <span className="tabular-nums text-[#f87171]">
              {formatCurrency(totalMoney('expense'))}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
