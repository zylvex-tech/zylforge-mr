export const DEFAULT_KERNEL_BASE = "http://localhost:8000";

export interface KernelHealth {
  online: boolean;
  version?: string;
  status?: string;
  raw?: unknown;
}

export interface KernelTool {
  name: string;
  description?: string;
  parameters?: unknown;
}

export interface KernelExecuteResult {
  ok: boolean;
  tool: string;
  result?: unknown;
  measurements?: Record<string, unknown>;
  verified?: boolean;
  artifact_url?: string;
  error?: string;
  raw?: unknown;
}

async function safeJson(res: Response): Promise<unknown> {
  try { return await res.json(); } catch { return null; }
}

export async function kernelHealth(base = DEFAULT_KERNEL_BASE): Promise<KernelHealth> {
  try {
    const res = await fetch(`${base}/health`, { method: "GET" });
    if (!res.ok) return { online: false, status: `HTTP ${res.status}`, raw: await safeJson(res) };
    const data = await safeJson(res);
    const d = (data && typeof data === "object") ? data as Record<string, unknown> : {};
    return {
      online: true,
      version: typeof d.version === "string" ? d.version : undefined,
      status: typeof d.status === "string" ? d.status : "ok",
      raw: data,
    };
  } catch (e) {
    return { online: false, status: e instanceof Error ? e.message : "UNREACHABLE" };
  }
}

export async function kernelTools(base = DEFAULT_KERNEL_BASE): Promise<{ ok: boolean; tools: KernelTool[]; error?: string }> {
  try {
    const res = await fetch(`${base}/tools`, { method: "GET" });
    if (!res.ok) return { ok: false, tools: [], error: `HTTP ${res.status}` };
    const data = await safeJson(res);
    // Tolerate several common shapes: {tools:[...]}, [...], {result:{tools:[...]}}
    let list: unknown[] = [];
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object") {
      const d = data as Record<string, unknown>;
      if (Array.isArray(d.tools)) list = d.tools;
      else if (d.result && typeof d.result === "object" && Array.isArray((d.result as Record<string, unknown>).tools))
        list = (d.result as Record<string, unknown>).tools as unknown[];
    }
    const tools: KernelTool[] = list.map((t) => {
      if (typeof t === "string") return { name: t };
      const o = (t && typeof t === "object") ? t as Record<string, unknown> : {};
      return {
        name: typeof o.name === "string" ? o.name : String(t),
        description: typeof o.description === "string" ? o.description : undefined,
        parameters: o.parameters,
      };
    });
    return { ok: true, tools };
  } catch (e) {
    return { ok: false, tools: [], error: e instanceof Error ? e.message : "UNREACHABLE" };
  }
}

export async function kernelExecute(
  tool: string,
  args: Record<string, unknown>,
  base = DEFAULT_KERNEL_BASE
): Promise<KernelExecuteResult> {
  try {
    const res = await fetch(`${base}/execute`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool, arguments: args }),
    });
    const data = await safeJson(res);
    if (!res.ok) {
      return { ok: false, tool, error: `HTTP ${res.status}`, raw: data };
    }
    const d = (data && typeof data === "object") ? data as Record<string, unknown> : {};
    const result = d.result ?? d.data ?? d;
    const measurements = (d.measurements && typeof d.measurements === "object")
      ? d.measurements as Record<string, unknown>
      : undefined;
    return {
      ok: true,
      tool,
      result,
      measurements,
      verified: typeof d.verified === "boolean" ? d.verified : undefined,
      artifact_url: typeof d.artifact_url === "string" ? d.artifact_url : undefined,
      raw: data,
    };
  } catch (e) {
    return { ok: false, tool, error: e instanceof Error ? e.message : "UNREACHABLE" };
  }
}