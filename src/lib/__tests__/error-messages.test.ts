import { describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { applyApiError, errorKey, toApiError } from "../error-messages";

const t = (key: string) => `t:${key}`;
const body = (code: string, extra = {}) => ({
  status: 400,
  data: { success: false, message: "m", code, request_id: "r", ...extra },
});

describe("toApiError", () => {
  it("reads the backend's error body", () => {
    expect(toApiError(body("EMAIL_TAKEN")).code).toBe("EMAIL_TAKEN");
  });

  it("reads a request that never arrived", () => {
    expect(toApiError({ status: "FETCH_ERROR", error: "x" }).code).toBe(
      "NETWORK_ERROR"
    );
  });

  it("does not trust anything else", () => {
    expect(toApiError(new Error("secret detail")).code).toBe("UNKNOWN");
    expect(toApiError({ status: 502, data: "<html>" }).code).toBe("UNKNOWN");
  });
});

describe("errorKey", () => {
  it("falls back for a code without a message", () => {
    expect(errorKey("INVALID_CODE")).toBe("INVALID_CODE");
    expect(errorKey("BRAND_NEW_CODE")).toBe("UNKNOWN");
  });

  it("has a text for the fallback itself", () => {
    expect(messages.errors.UNKNOWN).toBeTruthy();
  });
});

describe("applyApiError", () => {
  it("puts a known code on its field", () => {
    const setError = vi.fn();
    const rest = applyApiError(body("EMAIL_TAKEN"), {
      fields: ["email", "password"],
      setError,
      t,
    });
    expect(setError).toHaveBeenCalledWith(
      "email",
      { type: "server", message: "t:EMAIL_TAKEN" },
      { shouldFocus: true }
    );
    expect(rest).toBeNull();
  });

  it("returns the message when the form does not have that field", () => {
    const setError = vi.fn();
    const rest = applyApiError(body("EMAIL_TAKEN"), {
      fields: ["code"],
      setError,
      t,
    });
    expect(setError).not.toHaveBeenCalled();
    expect(rest).toBe("t:EMAIL_TAKEN");
  });

  it("puts validation errors on their fields and reports the others", () => {
    const setError = vi.fn();
    const error = body("VALIDATION_ERROR", {
      errors: [
        { field: "phone", message: "Enter a valid phone number" },
        { field: "surprise", message: "Extra inputs are not permitted" },
      ],
    });
    const rest = applyApiError(error, { fields: ["phone"], setError, t });
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError.mock.calls[0]?.[0]).toBe("phone");
    expect(rest).toBe("t:VALIDATION_ERROR");
  });

  it("puts a refusal that names its field on that field, in our words", () => {
    const setError = vi.fn();
    const error = body("ALREADY_EXISTS", {
      errors: [{ field: "code", message: "Already used" }],
    });
    expect(applyApiError(error, { fields: ["code"], setError, t })).toBeNull();
    expect(setError).toHaveBeenCalledWith(
      "code",
      { type: "server", message: "t:ALREADY_EXISTS" },
      { shouldFocus: true }
    );
  });

  it.each(["INVALID_DOCUMENT", "DOCUMENT_TOO_LARGE"])(
    "puts %s on the file",
    (code) => {
      const setError = vi.fn();
      const options = { fields: ["file" as const], setError, t };
      expect(applyApiError(body(code), options)).toBeNull();
      expect(setError).toHaveBeenCalledWith(
        "file",
        { type: "server", message: `t:${code}` },
        { shouldFocus: true }
      );
    }
  );
});
