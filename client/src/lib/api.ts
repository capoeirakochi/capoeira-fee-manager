const BASE = "/api";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "エラーが発生しました");
  }
  return data as T;
}

export const api = {
  // Auth
  me: () => request<{ authenticated: boolean; role?: string; memberId?: number; name?: string }>("GET", "/auth/me"),
  loginAdmin: (password: string) => request<{ role: string }>("POST", "/auth/login/admin", { password }),
  loginMember: (name: string, password: string) => request<{ role: string; memberId: number; name: string }>("POST", "/auth/login/member", { name, password }),
  logout: () => request<{ success: boolean }>("POST", "/auth/logout"),

  // Admin
  getMembers: () => request<{ id: number; name: string; created_at: string }[]>("GET", "/admin/members"),
  addMember: (name: string) => request<{ id: number; name: string }>("POST", "/admin/members", { name }),
  removeMember: (id: number) => request<{ success: boolean }>("DELETE", `/admin/members/${id}`),
  getPayments: (yearMonth: string) => request<{ id: number; member_id: number; year_month: string; paid: number }[]>("GET", `/admin/payments?yearMonth=${yearMonth}`),
  togglePayment: (memberId: number, yearMonth: string, paid: boolean) =>
    request<{ success: boolean }>("POST", "/admin/payments/toggle", { memberId, yearMonth, paid }),

  // Member
  myPayments: () => request<{ member: { id: number; name: string }; payments: { id: number; year_month: string; paid: number }[] }>("GET", "/member/payments"),
};
