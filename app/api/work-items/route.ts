import { z } from "zod";
import { db } from "@/lib/db";
import { getAuthorizedWorkspace } from "@/lib/workspace";

const kinds = ["outcome", "project", "task", "decision", "person"] as const;
const createSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("outcome"), title: z.string().trim().min(1).max(240), description: z.string().trim().max(8000).default(""), successCriteria: z.array(z.string().trim().min(1).max(500)).max(30).default([]), targetDate: z.string().datetime().optional() }),
  z.object({ kind: z.literal("project"), title: z.string().trim().min(1).max(240), description: z.string().trim().max(8000).default(""), outcomeId: z.string().uuid().optional(), priority: z.number().int().min(0).max(100).default(50), targetDate: z.string().datetime().optional() }),
  z.object({ kind: z.literal("task"), title: z.string().trim().min(1).max(240), description: z.string().trim().max(8000).default(""), projectId: z.string().uuid().optional(), priority: z.number().int().min(0).max(100).default(50), dueAt: z.string().datetime().optional() }),
  z.object({ kind: z.literal("decision"), title: z.string().trim().min(1).max(240), context: z.string().trim().max(8000).default(""), decision: z.string().trim().min(1).max(8000), rationale: z.string().trim().max(8000).default("") }),
  z.object({ kind: z.literal("person"), displayName: z.string().trim().min(1).max(160), relationship: z.string().trim().max(160).optional(), organization: z.string().trim().max(200).optional(), notes: z.string().trim().max(8000).default("") }),
]);
const patchSchema = z.object({
  kind: z.enum(kinds), id: z.string().uuid(),
  title: z.string().trim().min(1).max(240).optional(),
  description: z.string().trim().max(8000).optional(),
  status: z.string().trim().min(1).max(32).optional(),
  priority: z.number().int().min(0).max(100).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  rationale: z.string().trim().max(8000).optional(),
  notes: z.string().trim().max(8000).optional(),
}).refine((value) => Object.keys(value).some((key) => !["kind", "id"].includes(key)), "At least one field is required");

export async function GET(request: Request) {
  try {
    const { userId, workspace } = await getAuthorizedWorkspace(new URL(request.url).searchParams.get("workspaceId") ?? undefined);
    const sql = db();
    const [outcomes, projects, tasks, decisions, people] = await Promise.all([
      sql`select id,title,description,success_criteria,status,target_date,created_at,updated_at from outcomes where workspace_id=${workspace.id} and user_id=${userId} order by updated_at desc limit 200`,
      sql`select id,outcome_id,title,description,status,priority,target_date,created_at,updated_at from projects where workspace_id=${workspace.id} and user_id=${userId} order by updated_at desc limit 200`,
      sql`select id,project_id,milestone_id,title,description,status,priority,due_at,completed_at,created_at,updated_at from work_tasks where workspace_id=${workspace.id} and user_id=${userId} order by updated_at desc limit 500`,
      sql`select id,title,context,decision,rationale,status,decided_at,created_at,updated_at from decisions where workspace_id=${workspace.id} and user_id=${userId} order by updated_at desc limit 200`,
      sql`select id,display_name,relationship,organization,notes,created_at,updated_at from people where workspace_id=${workspace.id} and user_id=${userId} order by display_name asc limit 300`,
    ]);
    return Response.json({ workspaceId: workspace.id, outcomes, projects, tasks, decisions, people });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return Response.json({ error: /Authentication is required/i.test(message) ? message : "Work items unavailable" }, { status: /Authentication is required/i.test(message) ? 401 : 403 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid work item" }, { status: 400 });
    const { userId, workspace } = await getAuthorizedWorkspace(undefined, "editor");
    const sql = db();
    const item = parsed.data;
    let rows: any[];
    switch (item.kind) {
      case "outcome":
        rows = await sql`insert into outcomes (workspace_id,user_id,title,description,success_criteria,target_date) values (${workspace.id},${userId},${item.title},${item.description},${JSON.stringify(item.successCriteria)}::jsonb,${item.targetDate ?? null}) returning *`;
        break;
      case "project":
        rows = await sql`insert into projects (workspace_id,user_id,outcome_id,title,description,priority,target_date) select ${workspace.id},${userId},o.id,${item.title},${item.description},${item.priority},${item.targetDate ?? null} from (select 1) seed left join outcomes o on o.id=${item.outcomeId ?? null} and o.workspace_id=${workspace.id} and o.user_id=${userId} where ${item.outcomeId ?? null} is null or o.id is not null returning *`;
        break;
      case "task":
        rows = await sql`insert into work_tasks (workspace_id,user_id,project_id,title,description,priority,due_at) select ${workspace.id},${userId},p.id,${item.title},${item.description},${item.priority},${item.dueAt ?? null} from (select 1) seed left join projects p on p.id=${item.projectId ?? null} and p.workspace_id=${workspace.id} and p.user_id=${userId} where ${item.projectId ?? null} is null or p.id is not null returning *`;
        break;
      case "decision":
        rows = await sql`insert into decisions (workspace_id,user_id,title,context,decision,rationale) values (${workspace.id},${userId},${item.title},${item.context},${item.decision},${item.rationale}) returning *`;
        break;
      case "person":
        rows = await sql`insert into people (workspace_id,user_id,display_name,relationship,organization,notes) values (${workspace.id},${userId},${item.displayName},${item.relationship ?? null},${item.organization ?? null},${item.notes}) returning *`;
        break;
    }
    if (!rows[0]) return Response.json({ error: "The linked record was not found in this workspace" }, { status: 404 });
    return Response.json({ item: rows[0], kind: item.kind }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return Response.json({ error: /Authentication is required/i.test(message) ? message : "Unable to create work item" }, { status: /Authentication is required/i.test(message) ? 401 : /access denied|write access/i.test(message) ? 403 : 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = patchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid work item update" }, { status: 400 });
    const { userId, workspace } = await getAuthorizedWorkspace(undefined, "editor");
    const sql = db();
    const item = parsed.data;
    let rows: any[] = [];
    switch (item.kind) {
      case "outcome":
        rows = await sql`update outcomes set title=coalesce(${item.title ?? null},title),description=coalesce(${item.description ?? null},description),status=coalesce(${item.status ?? null},status),updated_at=now() where id=${item.id} and workspace_id=${workspace.id} and user_id=${userId} returning *`; break;
      case "project":
        rows = await sql`update projects set title=coalesce(${item.title ?? null},title),description=coalesce(${item.description ?? null},description),status=coalesce(${item.status ?? null},status),priority=coalesce(${item.priority ?? null},priority),target_date=case when ${item.dueAt === undefined ? null : item.dueAt}::timestamptz is null then target_date else ${item.dueAt ?? null} end,updated_at=now() where id=${item.id} and workspace_id=${workspace.id} and user_id=${userId} returning *`; break;
      case "task":
        rows = await sql`update work_tasks set title=coalesce(${item.title ?? null},title),description=coalesce(${item.description ?? null},description),status=coalesce(${item.status ?? null},status),priority=coalesce(${item.priority ?? null},priority),due_at=case when ${item.dueAt === undefined ? null : item.dueAt}::timestamptz is null then due_at else ${item.dueAt ?? null} end,completed_at=case when ${item.status ?? null}='done' then coalesce(completed_at,now()) when ${item.status ?? null} in ('todo','in_progress','blocked') then null else completed_at end,updated_at=now() where id=${item.id} and workspace_id=${workspace.id} and user_id=${userId} returning *`; break;
      case "decision":
        rows = await sql`update decisions set title=coalesce(${item.title ?? null},title),rationale=coalesce(${item.rationale ?? null},rationale),status=coalesce(${item.status ?? null},status),updated_at=now() where id=${item.id} and workspace_id=${workspace.id} and user_id=${userId} returning *`; break;
      case "person":
        rows = await sql`update people set display_name=coalesce(${item.title ?? null},display_name),notes=coalesce(${item.notes ?? item.description ?? null},notes),updated_at=now() where id=${item.id} and workspace_id=${workspace.id} and user_id=${userId} returning *`; break;
    }
    if (!rows[0]) return Response.json({ error: "Work item not found" }, { status: 404 });
    return Response.json({ item: rows[0], kind: item.kind });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return Response.json({ error: /Authentication is required/i.test(message) ? message : "Unable to update work item" }, { status: /Authentication is required/i.test(message) ? 401 : /access denied|write access/i.test(message) ? 403 : 500 });
  }
}
