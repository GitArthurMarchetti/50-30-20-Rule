import AnnualLink from "./AnnualLink";
import UserWelcome from "./UserWelcome";
import TransactionImportButton from "../../modal/TransactionImportButton";

interface DashboardHeaderProps {
  lastMonthsResult: number;
  selectedDate: Date;
}

export default function DashboardHeader({
  lastMonthsResult,
  selectedDate,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <UserWelcome
        lastMonthsResult={lastMonthsResult}
      />

      <div className="flex flex-wrap items-center gap-4">
        <TransactionImportButton />
        <AnnualLink selectedDate={selectedDate} />
      </div>
    </header>
  );
}

