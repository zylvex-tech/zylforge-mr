import { invoke } from "@tauri-apps/api/core";
import type { EdgeData, FaceData } from "./geometry-contract";

export type SelectedEntity =
  | { kind: "face"; entity: FaceData; id: string; faceKey?: string }
  | { kind: "edge"; entity: EdgeData; id: string; faceKey?: undefined };

export async function selectEntity(kind: SelectedEntity["kind"], id: string): Promise<SelectedEntity> {
  if (!/^\d+$/.test(id)) throw new Error(`invalid ${kind} entity id`);
  const raw = await invoke<string>("select_entity", { kind, id });
  return JSON.parse(raw) as SelectedEntity;
}
