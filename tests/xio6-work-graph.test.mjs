import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

test("XIO 6.0 migration persists canonical work, graph, Shadow, and learning entities", async () => {
  const sql = await fs.readFile("db/migrations/008_xio6_work_graph_shadow.sql", "utf8");
  for (const table of ["outcomes","projects","milestones","work_tasks","decisions","people","work_graph_nodes","work_graph_edges","shadow_observations","action_proposals","action_approvals","action_executions","outcome_verifications","learning_genome_signals","learning_events"]) {
    assert.match(sql, new RegExp("create table if not exists " + table + "\\s*\\("));
  }
  assert.match(sql, /unique\(workspace_id,idempotency_key\)/);
  assert.match(sql, /source_node_id <> target_node_id/);
  assert.match(sql, /signed_provider_result/);
});

test("Work Graph API scopes reads and writes to authenticated workspace membership", async () => {
  const route = await fs.readFile("app/api/work-graph/route.ts", "utf8");
  assert.match(route, /getAuthorizedWorkspace\(workspaceId\)/);
  assert.match(route, /getAuthorizedWorkspace\(parsed\.data\.workspaceId, "editor"\)/);
  assert.match(route, /source\.workspace_id=\$\{workspace\.id\}/);
  assert.match(route, /target\.workspace_id=\$\{workspace\.id\}/);
  assert.match(route, /Both graph nodes must exist in this workspace/);
});
