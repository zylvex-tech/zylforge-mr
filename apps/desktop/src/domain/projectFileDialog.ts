export type ProjectFileDialogResult =
  | { status: "CANCELLED" }
  | { status: "UNAVAILABLE"; code: "NATIVE_DIALOGS_UNAVAILABLE"; message: string };

export type ProjectFileDialogService = {
  openProject(): Promise<ProjectFileDialogResult>;
  saveProject(): Promise<ProjectFileDialogResult>;
  saveProjectAs(): Promise<ProjectFileDialogResult>;
};

export const unavailableProjectFileDialogService: ProjectFileDialogService = {
  async openProject() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
  async saveProject() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
  async saveProjectAs() {
    return { status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE", message: "Native project dialogs are unavailable in this environment." };
  },
};

