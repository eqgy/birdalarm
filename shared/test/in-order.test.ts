import { describe, expect, it } from "vitest";
import { inOrder } from "../src/in-order";

describe("inOrder", () => {
  it("doesn't start a call until the one before has finished, even if it failed", async () => {
    const log: string[] = [];
    const run = inOrder(async (name: string, ms: number) => {
      log.push(`start ${name}`);
      await new Promise((done) => setTimeout(done, ms));
      log.push(`end ${name}`);
      if (name === "a") throw new Error("a failed");
      return name;
    });
    const a = run("a", 20);
    const b = run("b", 0);
    await expect(a).rejects.toThrow("a failed");
    await expect(b).resolves.toBe("b");
    expect(log).toEqual(["start a", "end a", "start b", "end b"]);
  });
});
