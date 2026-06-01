import React, { useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../App";

export default function LoginPage() {
  const { refresh } = useAuth();
  const [tab, setTab] = useState<"admin" | "member">("member");
  const [password, setPassword] = useState("");
  const [memberName, setMemberName] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.loginAdmin(password);
      await refresh();
    } catch (err: any) {
      setError(err.message ?? "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.loginMember(memberName.trim(), memberPassword);
      await refresh();
    } catch (err: any) {
      setError(err.message ?? "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Decorative shapes */}
      <div className="shape shape-1" />
      <div className="shape shape-2" />
      <div className="shape shape-3" />
      <div className="shape shape-4" />

      <div className="login-card">
        <h1 className="login-title">カポエイラ月謝管理</h1>
        <p className="login-subtitle">グループの月謝支払い状況を管理</p>

        {/* Tabs */}
        <div className="login-tabs">
          <button
            className={`login-tab${tab === "member" ? " active" : ""}`}
            onClick={() => { setTab("member"); setError(""); }}
          >
            メンバー
          </button>
          <button
            className={`login-tab${tab === "admin" ? " active" : ""}`}
            onClick={() => { setTab("admin"); setError(""); }}
          >
            管理者
          </button>
        </div>

        {tab === "member" ? (
          <form onSubmit={handleMemberLogin}>
            <div className="form-group">
              <label htmlFor="memberName">お名前</label>
              <input
                id="memberName"
                type="text"
                placeholder="例: 山田 太郎"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label htmlFor="memberPassword">パスワード</label>
              <input
                id="memberPassword"
                type="password"
                placeholder="メンバー共通パスワード"
                value={memberPassword}
                onChange={(e) => setMemberPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="error-msg">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "ログイン中..." : "ログイン"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin}>
            <div className="form-group">
              <label htmlFor="adminPassword">管理者パスワード</label>
              <input
                id="adminPassword"
                type="password"
                placeholder="管理者パスワード"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
            </div>
            {error && <p className="error-msg">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "ログイン中..." : "管理者としてログイン"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
