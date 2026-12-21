import { formatCurrency } from "@/app/lib/formatters";
import { FaUserCircle } from "react-icons/fa";

interface UserWelcomeProps {
    lastMonthsResult: number;
}

import {
    Sheet,
    SheetContent,
    SheetTrigger,
} from "@/components/ui/sheet"
import { UserSheet } from "../UserSheetContent";

export default function UserWelcome({
    lastMonthsResult,
}: UserWelcomeProps) {

    const formattedResult = formatCurrency(lastMonthsResult)

    return (
        <div className="flex items-center gap-4">
            <Sheet>
                <SheetTrigger aria-label="Open account menu" className="cursor-pointer transition-opacity hover:opacity-80">
                    <FaUserCircle className="size-11 simple-button-style" />
                </SheetTrigger>

                <SheetContent side="left" className="border-none secondary-background">
                    <UserSheet />
                </SheetContent>
            </Sheet>

            <div className="transaction-background flex items-center gap-2 rounded-md px-4 py-2">
                <span className="text-sm secondary-text">
                    Previous balance
                </span>
                <span className={`font-bold ${lastMonthsResult < 0 ? "text-expense" : "text-income"}`}>
                    {formattedResult}
                </span>
            </div>
        </div>
    );
}

