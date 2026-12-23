"use client";

import { useState } from "react";

import { ConfirmDialog } from "./confirm-dialog";

interface Question {
  title: string;
  description: string;
  confirmLabel?: string;
  isDestructive?: boolean;
  /** Reports its own errors, for instance with useApiAction. */
  run: () => Promise<unknown>;
}

/** One ConfirmDialog for all the actions of a screen. Render `dialog` once. */
export function useConfirm() {
  // The question stays after closing, or its text would vanish before the dialog does.
  const [question, setQuestion] = useState<Question | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const confirm = async () => {
    setIsRunning(true);
    try {
      await question?.run();
    } finally {
      setIsRunning(false);
      setIsOpen(false);
    }
  };

  return {
    ask(next: Question) {
      setQuestion(next);
      setIsOpen(true);
    },
    dialog: question ? (
      <ConfirmDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title={question.title}
        description={question.description}
        confirmLabel={question.confirmLabel}
        isDestructive={question.isDestructive}
        isLoading={isRunning}
        onConfirm={() => void confirm()}
      />
    ) : null,
  };
}
