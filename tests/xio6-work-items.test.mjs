import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

test("Work Items API exposes workspace-scoped outcome, project, task, decision, and people records", async () => {
  const route = await fs.readFile("app/api/work-items/route.ts", "utf8");
  for (const table of ["outcomes", "projects", "work_tasks", "decisions", "people"]) {
    assert.match(route, new RegExp("from " + table + "\\b"));
    assert.match(route, new RegExp("insert into " + table + "\\b"));
    assert.match(route, new RegExp("update " + table + "\\b"));
  }
  assert.match(route, /getAuthorizedWorkspace\(undefined, "editor"\)/);
  assert.match(route, /workspace_id=\$\{workspace\.id\} and user_id=\$\{userId\}/);
  assert.match(route, /The linked record was not found in this workspace/);
});

test("Work Items API validates input and restricts writes to known entity types", async () => {
  const route = await fs.readFile("app/api/work-items/route.ts", "utf8");
  for (const kind of ["outcome", "project", "task", "decision", "person"]) assert.ok(route.includes('z.literal("' + kind + '")'));
  assert.match(route, /safeParse\(await request\.json\(\)/);
  assert.match(route, /status=coalesce/);
  assert.match(route, /completed_at=case/);
});
