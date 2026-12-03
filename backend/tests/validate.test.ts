import { describe, it, expect } from "vitest";
import { validateName } from "../src/lib/validate";

describe("validateName", () => {
  it("trims valid names", () => {
    expect(validateName(" Kunal ")).toBe("Kunal");
  });

  it("rejects short names", () => {
    expect(() => validateName("a")).toThrow();
  });

  it("rejects names longer than 100 characters", () => {
    expect(() => validateName("a".repeat(101))).toThrow();
  });
});
