"use client";

import { Plus } from "lucide-react";
import { useShop } from "@/components/shell/shop";
import { Button } from "@/components/ui";

export function AddExpenseButton() {
  const { openExpense } = useShop();
  return <Button onClick={openExpense}><Plus className="h-4 w-4" /> Add expense</Button>;
}
