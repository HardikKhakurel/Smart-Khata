"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui";
import { ExpenseDialog } from "./expense-dialog";

export function AddExpenseButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add expense</Button>
      <ExpenseDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
