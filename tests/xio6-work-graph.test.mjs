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
  assert.match(route, /s\.user_id=e\.user_id/);
  assert.match(route, /t\.user_id=e\.user_id/);
  assert.match(route, /Both graph nodes must exist in this workspace/);
});


test("Atlas maps private Work Graph nodes and relationships into the spatial field", async () => {
  const atlas = await fs.readFile("components/atlas/ZunaAtlasExperience.tsx", "utf8");
  assert.match(atlas, /fetch\(`\/api\/work-graph\?workspaceId=/);
  assert.match(atlas, /const graphNodes = \(workGraph\?\.nodes \?\? \[\]\)\.slice\(0, 36\)/);
  assert.match(atlas, /for \(const edge of \(workGraph\?\.edges \?\? \[\]\)\.slice\(0, 90\)\)/);
  assert.match(atlas, /ctx\.fillText\(node\.title\.slice\(0, 28\)/);
  assert.match(atlas, /\}, \[workGraph\]\)/);
});


test("Exelta arrival preserves the original spoken sequence and star reveal", async () => {
  const arrival = await fs.readFile("components/genesis/ZunaArrivalExperience.tsx", "utf8");
  const cosmic = await fs.readFile("app/zuna-arrival-cosmic.css", "utf8");
  for (const line of ["There you are!!", "you are finally here!", "I've been waiting for you to arrive.", "welcome.", "What's on your mind?", "Let's see.", "What could it become?"]) {
    assert.ok(arrival.includes(line), `Missing original arrival line: ${line}`);
  }
  assert.match(arrival, /if \(index === 3\) setArrivalStarLit\(true\)/);
  assert.match(arrival, /if \(index === ARRIVAL_LINES\.length - 1\) setArrivalStarBright\(true\)/);
  assert.match(cosmic, /\.zuna-arrival-stage\.star-lit/);
  assert.match(cosmic, /\.zuna-arrival-stage\.star-bright/);
});
