import { createElement } from "react";
import hotToast from "react-hot-toast";
import { LuInfo } from "react-icons/lu";

interface ToastOptions {
  /** A toast with the same id replaces the one that is showing. */
  id?: string;
}

/** The only way to show a toast. For results, never for errors in a form's fields. */
export const toast = {
  success: (message: string, options?: ToastOptions) =>
    hotToast.success(message, options),
  error: (message: string, options?: ToastOptions) =>
    hotToast.error(message, { duration: 6000, ...options }),
  info: (message: string, options?: ToastOptions) =>
    hotToast(message, {
      icon: createElement(LuInfo, {
        className: "size-5 shrink-0 text-info",
        "aria-hidden": true,
      }),
      ...options,
    }),
  dismiss: (id?: string) => hotToast.dismiss(id),
};
