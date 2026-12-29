import axios from "axios";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { parseYmd, todayBogota } from "@/lib/fixed-expenses/dates";
import { periodContaining } from "@/lib/period";

interface Salary {
  salary_net_monthly: number
  hire_date: Date
  pay_frequency: string
  salary_accumulated: number
}

const processData = (data: Salary) => {
  return {
    salary_net_monthly: Number(data.salary_net_monthly),
    hire_date: data.hire_date,
    pay_frequency: data.pay_frequency
  }
}

function ymdFromHireDate(hireDate: Date | string): string {
  return String(hireDate).slice(0, 10)
}

export default function useSalary(periodStartDay: number = 1) {
  const [loading, setLoading] = useState(true)
  const [salary, setSalary] = useState({} as Salary)
  const [refetching, setRefetching] = useState(false)

  const fetching = async () => {
    setLoading(true)
    try {
      const response = await axios.get('/api/salary')
      const { data } = response
      if (data.result) {
        let infoSalary = processData(data.result)
        const dailySalary = infoSalary.salary_net_monthly / 30;
        const startDate = new Date(infoSalary.hire_date);
        startDate.setHours(0, 0, 0, 0);

        const currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);

        let effectiveStartDate: Date

        if (periodStartDay === 1) {
          // Keep calendar day-1 behavior identical to the previous implementation.
          const startOfMonth = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            1
          );
          effectiveStartDate =
            startDate > startOfMonth ? startDate : startOfMonth;
        } else {
          const period = periodContaining(todayBogota(), periodStartDay)
          const { year, month, day } = parseYmd(period.start)
          const startOfPeriod = new Date(year, month - 1, day)
          startOfPeriod.setHours(0, 0, 0, 0)

          const hireYmd = ymdFromHireDate(infoSalary.hire_date)
          const hireParts = parseYmd(hireYmd)
          const hireLocal = new Date(hireParts.year, hireParts.month - 1, hireParts.day)
          hireLocal.setHours(0, 0, 0, 0)

          effectiveStartDate =
            hireLocal > startOfPeriod ? hireLocal : startOfPeriod
        }

        if (effectiveStartDate > currentDate) {
          return 0;
        }

        const millisecondsPerDay = 1000 * 60 * 60 * 24;
        const daysWorked =
          Math.floor(
            (currentDate.getTime() - effectiveStartDate.getTime()) /
              millisecondsPerDay
          ) + 1; // incluye hoy

        setSalary({
          hire_date: infoSalary.hire_date,
          salary_net_monthly: infoSalary.salary_net_monthly,
          pay_frequency: infoSalary.pay_frequency,
          salary_accumulated: Math.round(dailySalary * daysWorked)
        })
      }

    } catch (error) {
      toast.error(error as string)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetching()
  }, [refetching, periodStartDay])

  return {
    salary, loading, setRefetching
  }
}
