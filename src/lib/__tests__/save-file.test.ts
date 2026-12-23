import { expect, it, vi } from "vitest";

import { saveFile } from "../save-file";

it("downloads the file under its name, and lets go of it later", () => {
  vi.useFakeTimers();
  const create = vi.fn(() => "blob:file");
  const revoke = vi.fn();
  vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: revoke });
  const clicked: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    clicked.push(`${this.getAttribute("href")} ${this.download}`);
  });

  const file = new Blob(["x"]);
  saveFile(file, "log.xlsx");
  expect(create).toHaveBeenCalledWith(file);
  expect(clicked).toEqual(["blob:file log.xlsx"]);
  expect(revoke).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(revoke).toHaveBeenCalledWith("blob:file");

  vi.unstubAllGlobals();
  vi.useRealTimers();
});
