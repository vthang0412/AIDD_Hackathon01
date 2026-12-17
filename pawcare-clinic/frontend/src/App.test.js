import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("PawCare action handlers are declared at component scope", async () => {
  const source = await readFile(new URL("./App.jsx", import.meta.url), "utf8");
  const names = ["Create", "ConfirmCancel", "Reschedule", "Complete", "History", "Report"];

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

test("PawCare operations have separate workspaces and the table only exposes cancellation", async () => {
  const source = await readFile(new URL("./App.jsx", import.meta.url), "utf8");
  const tableBody = source.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1];

  for (const workspace of ["Danh sách", "Tạo đơn", "Đổi lịch", "Hoàn tất", "Lịch sử", "Báo cáo"]) {
    assert.ok(source.includes(workspace), `missing ${workspace} workspace`);
  }

  assert.ok(tableBody, "reservation table body should exist");
  assert.match(tableBody, /setPendingCancel\(stay\)/);
  assert.doesNotMatch(tableBody, /handleReschedule|handleComplete|handleHistory|newDates|loyaltyCodes|Đổi ngày|Hoàn tất|Lịch sử/);
});

test("cancellation requires explicit confirmation and can be backed out", async () => {
  const source = await readFile(new URL("./App.jsx", import.meta.url), "utf8");

  assert.match(source, /Xác nhận huỷ/);
  assert.match(source, /Quay lại/);
  assert.match(source, /onClick=\{handleConfirmCancel\}/);
  assert.match(source, /async function handleConfirmCancel\(\)/);
  assert.match(source, /await cancelStay\(pendingCancel\.id\)/);
});

test("stay selectors restrict operations to booked stays while history includes all stays", async () => {
  const source = await readFile(new URL("./App.jsx", import.meta.url), "utf8");

  assert.match(source, /const bookableStays = allStays\.filter\(\(stay\) => stay\.status === "BOOKED"\)/);
  assert.match(source, /bookableStays\.map\(/);
  assert.match(source, /allStays\.map\(/);
  assert.match(source, /disabled=\{!selectedRescheduleId/);
  assert.match(source, /disabled=\{!selectedCompleteId/);
  assert.match(source, /Không có đơn BOOKED phù hợp/);
});
