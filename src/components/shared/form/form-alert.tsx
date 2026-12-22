import { LuCircleAlert } from "react-icons/lu";

import { Alert, AlertDescription } from "@/components/ui/alert";

/** For an error that belongs to the whole form and to none of its fields. */
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Alert variant="destructive">
      <LuCircleAlert aria-hidden />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
