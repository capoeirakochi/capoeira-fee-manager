import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../App";

type Payment = { id: number; year_month: string; paid: number };

export default function MemberDashboard() {
  const { memberName, logout } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.myPayments()
      .then((data) => { setPayments(data.payments); })
      .catch((err) => { setError(err.message ?? "エラーが発生しました"); })
      .finally(() => setLoading(false));
  }, []);

  // Current month status
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentPayment = payments.find((p) => p.year_month === currentYM);
  const currentPaid = currentPayment ? currentPayment.paid === 1 : false;

  const formatYM = (ym: string) => {
    const [y, m] = ym.split("-");
    return `${y}年${parseInt(m)}月`;
  };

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
            <h1>{memberName}</h1>
            <p className="subtitle">月謝支払い状況</p>
          </div>
          <div className="header-right">
            <button className="btn btn-ghost btn-sm" onClick={logout}>ログアウト</button>
          </div>
        </div>

        {/* Current month status */}
        <div className="card" style={{ marginBottom: "1.5rem", textAlign: "center", padding: "2rem" }}>
          <p className="muted" style={{ marginBottom: "0.75rem" }}>
            {now.getFullYear()}年{now.getMonth() + 1}月の状況
          </p>
          {loading ? (
            <span className="badge badge-loading" style={{ fontSize: "1rem", padding: "0.5rem 1.5rem" }}>読み込み中...</span>
          ) : (
            <span
              className={`badge ${currentPaid ? "badge-paid" : "badge-unpaid"}`}
              style={{ fontSize: "1.1rem", padding: "0.6rem 2rem", cursor: "default" }}
            >
              {currentPaid ? "✓ 支払い済み" : "未払い"}
            </span>
          )}
        </div>

        {/* Payment history */}
        <div className="card">
          <h2 style={{ marginBottom: "1rem" }}>支払い履歴</h2>
          {loading ? (
            <p className="muted">読み込み中...</p>
          ) : error ? (
            <p className="error-msg">{error}</p>
          ) : payments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <p>支払い履歴がありません</p>
            </div>
          ) : (
            <div className="payment-history">
              {payments.map((p) => (
                <div key={p.id} className="payment-item">
                  <span className="payment-month">{formatYM(p.year_month)}</span>
                  <span className={`badge ${p.paid === 1 ? "badge-paid" : "badge-unpaid"}`} style={{ cursor: "default" }}>
                    {p.paid === 1 ? "支払い済み" : "未払い"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
