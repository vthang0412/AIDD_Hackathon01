import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("PawCare action handlers are declared at component scope", async () => {
  const source = await readFile(new URL("./App.jsx", import.meta.url), "utf8");
  const names = ["Cancel", "Reschedule", "Complete", "History", "Report"];

  for (const name of names) {
    const declaration = new RegExp(
      `^  async function handle${name}\\(`,
      "m"
    );
    assert.match(
      source,
      declaration,
      `handle${name} must be declared directly inside the App component`
    );
  }
});
