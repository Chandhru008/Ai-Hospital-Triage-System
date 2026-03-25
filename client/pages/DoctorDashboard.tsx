import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Stethoscope, AlertTriangle } from "lucide-react";
import type { Patient, TriageResult, PriorityLevel, DoctorOverride } from "@shared/api";

interface DoctorRow extends Patient {
  id: string;
  triage?: TriageResult;
  activePriority?: PriorityLevel;
  latestOverride?: DoctorOverride;
}

export default function DoctorDashboard() {
  const [rows, setRows] = useState<DoctorRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRows = async () => {
    setLoading(true);
    try {
      const patientsRes = await fetch("/api/patients");
      const patients = (await patientsRes.json()) as Patient[];

      const withMeta = await Promise.all(
        patients.map(async (p) => {
          const triageRes = await fetch(`/api/triage/${p.id}`);
          const triage = triageRes.ok ? ((await triageRes.json()) as TriageResult) : undefined;
          const overrideRes = await fetch(`/api/overrides/${p.id}`);
          const overrides = overrideRes.ok ? ((await overrideRes.json()) as DoctorOverride[]) : [];
          const latestOverride = overrides[overrides.length - 1];
          return {
            ...p,
            triage,
            latestOverride,
            activePriority: latestOverride?.newPriority || triage?.priority,
          } as DoctorRow;
        })
      );
      setRows(withMeta);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
    const timer = setInterval(fetchRows, 7000);
    return () => clearInterval(timer);
  }, []);

  const criticalCount = useMemo(
    () => rows.filter((r) => r.activePriority === "Critical").length,
    [rows]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-blue-300 hover:text-blue-200">
            <ArrowLeft className="w-4 h-4" /> Back to Main Dashboard
          </Link>
          <Link to="/analytics" className="text-sm border border-slate-700 rounded px-3 py-1.5 hover:bg-slate-800">
            Analytics
          </Link>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-cyan-400" />
            Doctor Dashboard
          </h1>
          <p className="text-slate-400 mt-1">Condensed list optimized for clinical decision-making.</p>
          <p className="text-red-400 mt-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Critical cases: {criticalCount}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-800/60">
              <tr>
                <th className="text-left p-3">Patient</th>
                <th className="text-left p-3">Symptoms</th>
                <th className="text-left p-3">Priority</th>
                <th className="text-left p-3">Score</th>
                <th className="text-left p-3">Latest Note</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="p-4 text-slate-400" colSpan={5}>Loading...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td className="p-4 text-slate-400" colSpan={5}>No patients available.</td></tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-800">
                    <td className="p-3">
                      <p className="font-semibold">{row.name}</p>
                      <p className="text-slate-400">{row.age}y, {row.gender}</p>
                    </td>
                    <td className="p-3 text-slate-300">{row.symptoms}</td>
                    <td className="p-3">{row.activePriority || "Pending"}</td>
                    <td className="p-3">{row.triage?.score ?? "-"}</td>
                    <td className="p-3 text-slate-400">{row.latestOverride?.doctorNote || "No doctor note"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
