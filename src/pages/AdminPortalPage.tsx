import React, { useMemo, useState } from 'react';
import { AlertCircle, Download, Shield, UserPlus } from 'lucide-react';
import { SlidingTabs } from '../components/SlidingTabs';
import { StatusLabel } from '../components/StatusLabel';
import { useCivic } from '../context/CivicContext';
import { CIVIC_CATEGORIES } from '../lib/categories';
import { JABALPUR_DEPARTMENTS, getDepartmentById } from '../lib/jabalpur';
import type { StaffRole } from '../types/civic';

export const AdminPortalPage: React.FC = () => {
  const {
    language,
    mode,
    complaints,
    publicIssues,
    auditLogs,
    escalations,
    routingRules,
    staffRegistry,
    runEscalationCheck,
    upsertRoutingRule,
    upsertStaffMember,
    updateModerationState,
  } = useCivic();

  const [tab, setTab] = useState<'overview' | 'escalations' | 'routing' | 'staff' | 'moderation' | 'audit'>('overview');
  const [escalationMsg, setEscalationMsg] = useState<string | null>(null);

  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('officer');
  const [newStaffDept, setNewStaffDept] = useState('jmc-roads');

  const [ruleCat, setRuleCat] = useState(CIVIC_CATEGORIES[0].slug);
  const [ruleDept, setRuleDept] = useState('jmc-roads');
  const [ruleWard, setRuleWard] = useState('');

  const deptCounts = useMemo(() => {
    const counts = new Map<string, { total: number; resolved: number }>();
    for (const c of complaints) {
      const curr = counts.get(c.assignedDepartmentId) ?? { total: 0, resolved: 0 };
      curr.total += 1;
      if (c.status === 'resolved') curr.resolved += 1;
      counts.set(c.assignedDepartmentId, curr);
    }
    return Array.from(counts.entries()).map(([deptId, stats]) => ({
      dept: getDepartmentById(deptId),
      ...stats,
    }));
  }, [complaints]);

  const maxDeptTotal = Math.max(1, ...deptCounts.map((d) => d.total));

  const handleRunEscalation = async () => {
    const count = await runEscalationCheck();
    setEscalationMsg(
      count > 0
        ? `Recorded ${count} new SLA escalation event(s) in the audit trail.`
        : 'No new overdue complaints exceeded configured verification or resolution targets.'
    );
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffUid.trim() || !newStaffName.trim() || !newStaffEmail.trim()) return;
    await upsertStaffMember({
      uid: newStaffUid.trim(),
      displayName: newStaffName.trim(),
      email: newStaffEmail.trim(),
      role: newStaffRole,
      departmentId: newStaffDept,
      jurisdictions: ['Jabalpur Municipal Wards'],
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setNewStaffUid('');
    setNewStaffName('');
    setNewStaffEmail('');
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertRoutingRule({
      id: `rule_${ruleCat}_${Date.now()}`,
      categorySlug: ruleCat,
      wardPattern: ruleWard.trim() || undefined,
      departmentId: ruleDept,
      priority: ruleWard.trim() ? 25 : 15,
      active: true,
      updatedAt: new Date().toISOString(),
    });
    setRuleWard('');
  };

  const handleExportCsv = () => {
    const headers = ['Reference', 'Category', 'Locality', 'Ward', 'Department', 'Status', 'Urgency', 'CreatedAt'];
    const rows = complaints.map((c) =>
      [c.referenceCode, c.categorySlug, c.locality, c.ward || '', c.assignedDepartmentId, c.status, c.urgency, c.createdAt]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nagarfix-jabalpur-oversight-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#087F8C]">
            District Administration Portal · {mode === 'demo' ? 'Simulated Oversight Dataset' : 'Live Firestore Oversight'}
          </p>
          <h1 className="text-2xl font-bold text-[#14283F]">Jabalpur District Civic Oversight</h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="nf-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14283F] cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#087F8C]" aria-hidden="true" />
          <span>Export Aggregated CSV</span>
        </button>
      </div>

      {/* Portal Sub-navigation */}
      <SlidingTabs
        ariaLabel="District Administration Sections"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'overview', label: 'Overview & Analytics' },
          { id: 'escalations', label: `Escalations (${escalations.length})` },
          { id: 'routing', label: 'Routing Rules' },
          { id: 'staff', label: 'Staff Registry' },
          { id: 'moderation', label: 'Public Moderation' },
          { id: 'audit', label: 'Audit History' },
        ]}
      />

      {tab === 'overview' && (
        <div className="nf-enter space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total District Complaints</p>
              <p className="mt-2 text-2xl font-bold text-[#14283F] tabular-nums">{complaints.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Citizen-Confirmed Resolved</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                {complaints.filter((c) => c.status === 'resolved').length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Reopened Cases</p>
              <p className="mt-2 text-2xl font-bold text-red-700 tabular-nums">
                {complaints.filter((c) => c.status === 'reopened').length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Active Staff Accounts</p>
              <p className="mt-2 text-2xl font-bold text-[#087F8C] tabular-nums">
                {staffRegistry.filter((s) => s.active).length}
              </p>
            </div>
          </div>

          {/* Department Breakdown Bar Visualization (GPU scaleX transform) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#14283F]">Department Workload Distribution</h2>
            {deptCounts.length === 0 ? (
              <p className="text-sm text-slate-500">No complaints recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {deptCounts.map(({ dept, total, resolved }) => (
                  <div key={dept.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#14283F]">{dept.nameEn.replace(' (Suggested)', '')}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {resolved}/{total} resolved
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="nf-progress-bar h-full w-full bg-[#087F8C] rounded-full"
                        style={{ transform: `scaleX(${Math.max(0.04, total / maxDeptTotal)})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'escalations' && (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#14283F]">SLA Target & Escalation Evaluation</h2>
              <p className="text-xs text-slate-600 mt-1">
                Automatic background cron loops are not active in serverless mode; administrators can run idempotent SLA evaluation on demand.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunEscalation}
              className="nf-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold hover:bg-[#1e3a5a] cursor-pointer"
            >
              <AlertCircle className="w-4 h-4 text-[#F4A340]" aria-hidden="true" />
              <span>Run Overdue Evaluation</span>
            </button>
          </div>

          {escalationMsg && (
            <p role="status" className="nf-status-enter text-xs font-medium text-[#087F8C] bg-[#E5F3F4] px-3 py-2 rounded-lg">
              {escalationMsg}
            </p>
          )}

          {escalations.length === 0 ? (
            <p className="text-sm text-slate-500">No escalation records logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {escalations.map((e) => (
                <div key={e.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-[#14283F]">{e.referenceCode || e.complaintId}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="font-semibold text-amber-800">{e.level}</span>
                    <p className="text-slate-600 mt-0.5">{e.reason}</p>
                  </div>
                  <span className="font-mono text-slate-500 tabular-nums shrink-0">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'routing' && (
        <div className="nf-enter grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddRule} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-[#14283F]">Add Routing Override Rule</h2>
            <div>
              <label className="block text-xs font-semibold text-[#14283F] mb-1">Category</label>
              <select
                value={ruleCat}
                onChange={(e) => setRuleCat(e.target.value)}
                className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CIVIC_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14283F] mb-1">Target Department</label>
              <select
                value={ruleDept}
                onChange={(e) => setRuleDept(e.target.value)}
                className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {JABALPUR_DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>{d.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14283F] mb-1">Ward / Locality Keyword (Optional)</label>
              <input
                type="text"
                value={ruleWard}
                onChange={(e) => setRuleWard(e.target.value)}
                placeholder="e.g., Ward 14 or Civil Lines"
                className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="nf-tactile w-full py-2.5 rounded-lg bg-[#087F8C] text-white text-xs font-semibold cursor-pointer">
              Save Routing Rule
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {routingRules.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#14283F]">{r.categorySlug}</p>
                  <p className="text-slate-500">
                    → {getDepartmentById(r.departmentId).shortCode}
                    {r.wardPattern ? ` (Match: ${r.wardPattern})` : ''}
                  </p>
                </div>
                <span className="font-mono text-slate-500">Priority {r.priority}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="nf-enter grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddStaff} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
            <div className="flex items-center gap-2 text-[#087F8C]">
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#14283F]">Provision Staff Member</h2>
            </div>
            <input
              type="text"
              required
              placeholder="Firebase User UID"
              value={newStaffUid}
              onChange={(e) => setNewStaffUid(e.target.value)}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Officer Full Name"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              required
              placeholder="Official Email"
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="officer">Department Officer</option>
              <option value="supervisor">Department Supervisor</option>
              <option value="district_admin">District Admin</option>
            </select>
            <select
              value={newStaffDept}
              onChange={(e) => setNewStaffDept(e.target.value)}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {JABALPUR_DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>{d.shortCode} — {d.nameEn}</option>
              ))}
            </select>
            <button type="submit" className="nf-tactile w-full py-2.5 rounded-lg bg-[#14283F] text-white text-xs font-semibold cursor-pointer">
              Grant Staff Role
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {staffRegistry.map((s) => (
              <div key={s.uid} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-bold text-[#14283F]">{s.displayName}</p>
                  <p className="text-slate-500">
                    {s.role} · {s.departmentId} · {s.email}
                  </p>
                </div>
                <span className={`font-semibold ${s.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {s.active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {publicIssues.map((p) => (
            <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#087F8C]">{p.referenceCode}</span>
                  <StatusLabel status={p.status} language={language} />
                </div>
                <p className="text-sm font-bold text-[#14283F] mt-0.5">{p.subject}</p>
                <p className="text-slate-500">{p.locality} · Moderation: <strong>{p.moderationState}</strong></p>
              </div>
              <div className="flex items-center gap-2">
                {(['approved', 'pending', 'hidden'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateModerationState(p.id, st)}
                    className={`nf-tactile px-3 py-1.5 rounded border text-xs font-semibold capitalize cursor-pointer ${
                      p.moderationState === st
                        ? 'bg-[#14283F] text-white border-[#14283F]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No audit records yet.</div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-[#087F8C] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#14283F]">
                      {log.action} <span className="font-normal text-slate-500">({log.actorRole})</span>
                    </p>
                    <p className="text-slate-600 mt-0.5">{log.summary}</p>
                  </div>
                </div>
                <span className="font-mono text-slate-500 tabular-nums">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
