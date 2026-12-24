export interface ActiveTenantState {
  vendorId?: string;
  vendorName?: string;
  branchId?: string;
  branchName?: string;
}

const TENANT_STORAGE_KEY = "nexora_active_tenant_v1";
export const TENANT_CHANGED_EVENT = "nexora_tenant_changed";

export function getActiveTenant(): ActiveTenantState {
  try {
    const raw = localStorage.getItem(TENANT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function setActiveTenant(next: ActiveTenantState): void {
  try {
    localStorage.setItem(TENANT_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(TENANT_CHANGED_EVENT, { detail: next }));
  } catch (err) {
    console.error("Failed to save active tenant context:", err);
  }
}

export function clearActiveTenant(): void {
  try {
    localStorage.removeItem(TENANT_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(TENANT_CHANGED_EVENT, { detail: {} }));
  } catch {
    // ignore storage errors
  }
}
