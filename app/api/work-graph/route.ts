import { z } from "zod";
import { db } from "@/lib/db";
import { getAuthorizedWorkspace } from "@/lib/workspace";

const nodeSchema = z.object({
  type: z.literal("node"),
  workspaceId: z.string().uuid().optional(),
  nodeType: z.enum(["outcome","project","milestone","task","document","research","decision","person","event","memory","learning","shadow"]),
  entityId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1).max(240),
  summary: z.string().trim().max(4_000).default(""),
  status: z.string().trim().min(1).max(48).default("active"),
  confidence: z.number().int().min(0).max(100).optional().nullable(),
  provenance: z.record(z.string(), z.unknown()).default({}),
  metadata: z.record(z.string(), z.unknown()).default({}),
});
const edgeSchema = z.object({
  type: z.literal("edge"),
  workspaceId: z.string().uuid().optional(),
  sourceNodeId: z.string().uuid(),
  targetNodeId: z.string().uuid(),
  relationType: z.enum(["supports","depends_on","blocks","derived_from","related","owns","advances","contradicts","supersedes"]),
  confidence: z.number().int().min(0).max(100).default(100),
  provenance: z.record(z.string(), z.unknown()).default({}),
});
const createSchema = z.discriminatedUnion("type", [nodeSchema, edgeSchema]);

export async function GET(request: Request) {
  try {
    const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? undefined;
    const { userId, workspace } = await getAuthorizedWorkspace(workspaceId);
    const sql = db();
    const [nodes, edges] = await Promise.all([
      sql`select id,node_type,entity_id,title,summary,status,confidence,provenance,metadata,created_at,updated_at
          from work_graph_nodes where workspace_id=${workspace.id} and user_id=${userId}
          order by updated_at desc limit 1000`,
      sql`select e.id,e.source_node_id,e.target_node_id,e.relation_type,e.confidence,e.provenance,e.created_at
          from work_graph_edges e
          join work_graph_nodes s on s.id=e.source_node_id and s.workspace_id=e.workspace_id and s.user_id=e.user_id
          join work_graph_nodes t on t.id=e.target_node_id and t.workspace_id=e.workspace_id and t.user_id=e.user_id
          where e.workspace_id=${workspace.id} and e.user_id=${userId}
          order by e.created_at desc limit 5000`,
    ]);
    return Response.json({ workspaceId: workspace.id, nodes, edges });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Work Graph";
    if (/Authentication is required/i.test(message)) return Response.json({ error: message }, { status: 401 });
    return Response.json({ error: "Work Graph access denied" }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid Work Graph record" }, { status: 400 });
    const { userId, workspace } = await getAuthorizedWorkspace(parsed.data.workspaceId, "editor");
    const sql = db();
    if (parsed.data.type === "node") {
      const item = parsed.data;
      const rows = await sql`
        insert into work_graph_nodes
          (workspace_id,user_id,node_type,entity_id,title,summary,status,confidence,provenance,metadata)
        values
          (${workspace.id},${userId},${item.nodeType},${item.entityId ?? null},${item.title},${item.summary},
           ${item.status},${item.confidence ?? null},${JSON.stringify(item.provenance)}::jsonb,${JSON.stringify(item.metadata)}::jsonb)
        returning id,node_type,entity_id,title,summary,status,confidence,provenance,metadata,created_at,updated_at
      `;
      return Response.json({ node: rows[0] }, { status: 201 });
    }
    const item = parsed.data;
    const rows = await sql`
      insert into work_graph_edges (workspace_id,user_id,source_node_id,target_node_id,relation_type,confidence,provenance)
      select ${workspace.id},${userId},source.id,target.id,${item.relationType},${item.confidence},${JSON.stringify(item.provenance)}::jsonb
      from work_graph_nodes source
      join work_graph_nodes target on target.id=${item.targetNodeId} and target.workspace_id=${workspace.id} and target.user_id=${userId}
      where source.id=${item.sourceNodeId} and source.workspace_id=${workspace.id} and source.user_id=${userId}
      returning id,source_node_id,target_node_id,relation_type,confidence,provenance,created_at
    `;
    if (!rows[0]) return Response.json({ error: "Both graph nodes must exist in this workspace" }, { status: 404 });
    return Response.json({ edge: rows[0] }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create Work Graph record";
    if (/Authentication is required/i.test(message)) return Response.json({ error: message }, { status: 401 });
    if (/access denied|write access/i.test(message)) return Response.json({ error: message }, { status: 403 });
    if (/duplicate key|unique constraint/i.test(message)) return Response.json({ error: "This Work Graph relationship already exists" }, { status: 409 });
    return Response.json({ error: "Unable to create Work Graph record" }, { status: 500 });
  }
}
