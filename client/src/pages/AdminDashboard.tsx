import React, { useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";
import { useAuth } from "../App";

type Member = { id: number; name: string; created_at: string };
type Payment = { id: number; member_id: number; year_month: string; paid: number };

function ConfirmDialog({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3>メンバーを削除</h3>
        <p>「{name}」を削除してもよろしいですか？この操作は取り消せません。</p>
        <div className="dialog-actions">
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>キャンセル</button>
          <button
            className="btn btn-sm"
            style={{ background: "#ef4444", color: "#fff" }}
            onClick={onConfirm}
          >
            削除する
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const yearMonth = `${year}-${String(month).padStart(2, "0")}`;

  const loadMembers = useCallback(async () => {
    try {
      const data = await api.getMembers();
      setMembers(data);
    } catch {}
  }, []);

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    try {
      const data = await api.getPayments(yearMonth);
      setPayments(data);
    } catch {} finally {
      setPaymentsLoading(false);
    }
  }, [yearMonth]);

  useEffect(() => { loadMembers(); }, [loadMembers]);
  useEffect(() => { loadPayments(); }, [loadPayments]);

  const getStatus = (memberId: number): boolean | null => {
    if (paymentsLoading) return null;
    const p = payments.find((x) => x.member_id === memberId);
    return p ? p.paid === 1 : false;
  };

  const handleToggle = async (memberId: number) => {
    const current = getStatus(memberId);
    if (current === null) return;
    const newPaid = !current;
    // Optimistic update
    setPayments((prev) => {
      const exists = prev.find((x) => x.member_id === memberId && x.year_month === yearMonth);
      if (exists) {
        return prev.map((x) =>
          x.member_id === memberId && x.year_month === yearMonth ? { ...x, paid: newPaid ? 1 : 0 } : x
        );
      }
      return [...prev, { id: Date.now(), member_id: memberId, year_month: yearMonth, paid: newPaid ? 1 : 0 }];
    });
    try {
      await api.togglePayment(memberId, yearMonth, newPaid);
    } catch {
      await loadPayments(); // rollback
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    if (!newName.trim()) return;
    try {
      await api.addMember(newName.trim());
      setNewName("");
      await loadMembers();
    } catch (err: any) {
      setAddError(err.message ?? "追加に失敗しました");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.removeMember(deleteTarget.id);
      setDeleteTarget(null);
      await loadMembers();
      await loadPayments();
    } catch {}
  };

  const prevMonth = () => {
    if (month === 1) { setYear(year - 1); setMonth(12); }
    else setMonth(month - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setYear(year + 1); setMonth(1); }
    else setMonth(month + 1);
  };

  const paidCount = members.filter((m) => getStatus(m.id) === true).length;
  const unpaidCount = members.filter((m) => getStatus(m.id) === false).length;

  return (
    <div className="page">
      <div className="shape shape-1" />
      <div className="shape shape-2" />
      <div className="shape shape-3" />
      <div className="shape shape-4" />

      <div className="container content">
        {/* Header */}
        <div className="page-header">
          <div>
            <h1>月謝管理</h1>
            <p className="subtitle">管理者ダッシュボード</p>
          </div>
          <div className="header-right">
            <button className="btn btn-ghost btn-sm" onClick={logout}>ログアウト</button>
          </div>
        </div>

        {/* Month nav */}
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="month-nav">
              <button className="btn btn-outline btn-sm" onClick={prevMonth}>‹</button>
              <span className="month-label">{year}年{month}月</span>
              <button className="btn btn-outline btn-sm" onClick={nextMonth}>›</button>
            </div>
            <div className="stats-row" style={{ margin: 0, gap: "0.5rem" }}>
              <div className="stat-card stat-paid" style={{ padding: "0.6rem 1rem" }}>
                <div className="stat-number" style={{ fontSize: "1.4rem" }}>{paidCount}</div>
                <div className="stat-label">支払い済み</div>
              </div>
              <div className="stat-card stat-unpaid" style={{ padding: "0.6rem 1rem" }}>
                <div className="stat-number" style={{ fontSize: "1.4rem" }}>{unpaidCount}</div>
                <div className="stat-label">未払い</div>
              </div>
            </div>
          </div>
        </div>

        {/* Members list */}
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <h2 style={{ marginBottom: "1rem" }}>メンバー一覧</h2>
          {members.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <p>メンバーがいません。下のフォームから追加してください。</p>
            </div>
          ) : (
            <div>
              {members.map((m) => {
                const status = getStatus(m.id);
                return (
                  <div key={m.id} className="member-row">
                    <span className="member-name">{m.name}</span>
                    <div className="member-actions">
                      {status === null ? (
                        <span className="badge badge-loading">...</span>
                      ) : (
                        <button
                          className={`badge ${status ? "badge-paid" : "badge-unpaid"}`}
                          onClick={() => handleToggle(m.id)}
                          title="クリックで切り替え"
                        >
                          {status ? "支払い済み" : "未払い"}
                        </button>
                      )}
                      <button
                        className="btn btn-danger"
                        onClick={() => setDeleteTarget(m)}
                        title="削除"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add member */}
          <div className="divider" />
          <form onSubmit={handleAdd}>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="text"
                placeholder="新しいメンバーの名前"
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setAddError(""); }}
                style={{ flex: 1, marginBottom: 0 }}
              />
              <button
                type="submit"
                className="btn btn-sm"
                style={{ background: "#0a0a0a", color: "#fff", whiteSpace: "nowrap" }}
                disabled={!newName.trim()}
              >
                ＋ 追加
              </button>
            </div>
            {addError && <p className="error-msg" style={{ marginTop: "0.4rem" }}>{addError}</p>}
          </form>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          name={deleteTarget.name}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
