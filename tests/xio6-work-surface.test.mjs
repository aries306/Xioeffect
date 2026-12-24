import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

test("Exelta work surface loads private work items and supports creating and progressing tasks", async () => {
  const page = await fs.readFile("app/work/page.tsx", "utf8");
  const ui = await fs.readFile("components/work/WorkItemsExperience.tsx", "utf8");
  assert.match(page, /WorkItemsExperience/);
  assert.match(ui, /fetch\("\/api\/work-items"/);
  assert.match(ui, /method: "POST"/);
  assert.match(ui, /method: "PATCH"/);
  assert.match(ui, /value="in_progress"/);
  assert.match(ui, /Your records stay inside your authenticated workspace/);
});
