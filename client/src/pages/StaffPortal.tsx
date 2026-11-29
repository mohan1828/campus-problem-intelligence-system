import { useState } from 'react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle,
  PlayCircle,
  PauseCircle,
  Building2,
  ServerCrash,
  X,
  Users,
  CheckSquare,
  Square,
  Save,
  Plus,
  ClipboardList,
  AlertCircle,
} from 'lucide-react';

interface ChecklistItem {
  id: number;
  task: string;
  done: boolean;
}

function getSopTemplate(complaint: any): { summary: string; steps: ChecklistItem[] } {
  const category = (complaint?.category || 'INFRASTRUCTURE').toUpperCase();
  const assetName = complaint?.asset?.name || 'target asset';
  const locName = complaint?.asset?.location?.name || complaint?.location?.name || 'campus location';

  const templates: Record<string, { summary: string; tasks: string[] }> = {
    NETWORK: {
      summary: `Inspect physical link, switch port status, PoE/power feed, and gateway reachability for ${assetName} at ${locName}.`,
      tasks: [
        `Verify power supply and PoE LED status on ${assetName}`,
        'Inspect Ethernet/fiber patch cables and wall keystone connections',
        'Check upstream switch/router port status and link speed',
        'Run ping/packet-loss diagnostic test from campus core subnet',
        'Confirm stable WiFi/network connectivity on-site',
      ],
    },
    ELECTRICAL: {
      summary: `Follow lockout/tagout safety before inspecting breakers, wiring, and voltage load for ${assetName} at ${locName}.`,
      tasks: [
        `Isolate circuit breaker and verify zero-voltage safety for ${assetName}`,
        'Inspect panel terminals, fuses, and wiring for heat or burn marks',
        'Test input/output voltage and UPS/load stability with multimeter',
        'Repair or replace faulty switch, capacitor, or luminaire component',
        'Restore power and verify normal load operation',
      ],
    },
    WATER_SUPPLY: {
      summary: `Verify main supply pressure, filtration cartridges, and pump/tank levels for ${assetName} at ${locName}.`,
      tasks: [
        `Check incoming water supply pressure and isolation valve for ${assetName}`,
        'Inspect RO/UV filters, cooling compressor, or pump motor operation',
        'Sanitize outlet nozzles and check for TDS/temperature anomalies',
        'Verify overflow sensors and drainage lines are clear',
        'Confirm steady clean water output at point of use',
      ],
    },
    PLUMBING: {
      summary: `Shut off local supply valve, locate leak/blockage, and pressure-test seals on ${assetName} at ${locName}.`,
      tasks: [
        `Shut off local isolation valve serving ${assetName}`,
        'Inspect joints, gaskets, traps, and pipelines for leaks or blockage',
        'Clear obstruction or replace damaged valve/washer/pipe section',
        'Slowly restore pressure and inspect for zero seepage over 5 minutes',
        'Clean work area and verify normal drainage flow',
      ],
    },
    AUDIO_VISUAL: {
      summary: `Check power, display input signal, lamp/panel health, and audio routing for ${assetName} at ${locName}.`,
      tasks: [
        `Check AC power and indicator/lamp status on ${assetName}`,
        'Inspect HDMI/VGA/audio cables and wall interface plate',
        'Test projection alignment, brightness, or speaker output levels',
        'Replace faulty coupler/cable or reset AV matrix controller',
        'Verify clean audio & video playback with test source',
      ],
    },
    SECURITY: {
      summary: `Verify controller link, NVR/server heartbeat, and backup power for ${assetName} at ${locName}.`,
      tasks: [
        `Verify DC/PoE power and link status on ${assetName}`,
        'Check connectivity to Security Access Controller / NVR',
        'Inspect optical lens, biometric sensor, or boom relay mechanism',
        'Test live feed capture or badge/biometric verification',
        'Confirm log sync with Security Office console',
      ],
    },
    LABORATORY: {
      summary: `Inspect lab workstation/equipment power, calibration, and safety interlocks for ${assetName} at ${locName}.`,
      tasks: [
        `Verify UPS/mains power and safety earth on ${assetName}`,
        'Inspect hardware peripherals, probes, or OS/firmware diagnostics',
        'Run standard calibration or self-test routine',
        'Replace defective module/peripheral if required',
        'Verify lab equipment readiness with department custodian',
      ],
    },
    INFRASTRUCTURE: {
      summary: `Conduct structural, HVAC, or fixture safety assessment for ${assetName} at ${locName}.`,
      tasks: [
        `Inspect physical condition and mounting safety of ${assetName}`,
        'Check HVAC airflow/thermostat or mechanical hinges/locks',
        'Perform structural repair, tightening, or part replacement',
        'Verify area safety and accessibility compliance',
        'Confirm issue resolution on-site',
      ],
    },
  };

  const selected = templates[category] || templates.INFRASTRUCTURE;
  return {
    summary: selected.summary,
    steps: selected.tasks.map((task, idx) => ({ id: idx + 1, task, done: false })),
  };
}

export default function StaffPortal() {
  const { complaints, fetchGlobalState } = useStore();
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [sopNotes, setSopNotes] = useState('');
  const [newStepText, setNewStepText] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'HIGH_PRIORITY'>('OPEN');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [localChecklist, setLocalChecklist] = useState<ChecklistItem[]>([]);

  // Unified staff login sees all maintenance tasks (with optional category filter)
  const categoryFiltered =
    categoryFilter === 'ALL'
      ? complaints
      : complaints.filter((c) => c.category === categoryFilter);

  const filteredTasks = categoryFiltered.filter((c) => {
    if (activeTab === 'OPEN') return c.status === 'OPEN';
    if (activeTab === 'IN_PROGRESS') return c.status === 'IN_PROGRESS';
    if (activeTab === 'RESOLVED') return c.status === 'RESOLVED';
    if (activeTab === 'HIGH_PRIORITY') {
      return (c.priority === 'HIGH' || c.priority === 'CRITICAL') && c.status !== 'RESOLVED';
    }
    return true;
  });

  const openResolutionModal = (c: any) => {
    setSelectedComplaint(c);
    setResolutionNote(c.resolutionNote || '');
    setSopNotes(c.sopNotes || '');
    setNewStepText('');
    setModalFeedback(null);

    const template = getSopTemplate(c);
    if (c.checklist) {
      try {
        const parsed = JSON.parse(c.checklist);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalChecklist(parsed);
          return;
        }
      } catch {
        // Fallback to generated SOP template if stored JSON is invalid
      }
    }
    setLocalChecklist(template.steps);
  };

  const toggleChecklistItem = (id: number) => {
    setLocalChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleAddChecklistStep = () => {
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    setLocalChecklist((prev) => [
      ...prev,
      { id: Date.now(), task: trimmed, done: false },
    ]);
    setNewStepText('');
  };

  const saveProgress = async () => {
    if (!selectedComplaint) return;
    setIsUpdating(true);
    setModalFeedback(null);
    try {
      const updated = await apiFetch(`/api/complaints/${selectedComplaint.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          checklist: JSON.stringify(localChecklist),
          sopNotes,
          resolutionNote,
        }),
      });
      setSelectedComplaint(updated);
      await fetchGlobalState();
      setModalFeedback({ type: 'success', text: 'SOP & repair progress saved to database.' });
    } catch (e: any) {
      setModalFeedback({ type: 'error', text: e?.message || 'Failed to save progress.' });
    } finally {
      setIsUpdating(false);
    }
  };

  const updateStatus = async (id: string, status: string, notes?: string) => {
    setIsUpdating(true);
    setModalFeedback(null);
    try {
      const bodyPayload: any = { status };
      if (selectedComplaint && selectedComplaint.id === id) {
        bodyPayload.checklist = JSON.stringify(localChecklist);
        bodyPayload.sopNotes = sopNotes;
        bodyPayload.resolutionNote = (notes ?? resolutionNote).trim();
      }

      await apiFetch(`/api/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bodyPayload),
      });
      await fetchGlobalState();
      if (status === 'RESOLVED') {
        setSelectedComplaint(null);
      }
    } catch (e: any) {
      setModalFeedback({ type: 'error', text: e?.message || 'Failed to update complaint status.' });
    } finally {
      setIsUpdating(false);
    }
  };

  const sopMeta = selectedComplaint ? getSopTemplate(selectedComplaint) : null;
  const allStepsDone = localChecklist.length > 0 && localChecklist.every((i) => i.done);
  const canResolve = allStepsDone && resolutionNote.trim().length > 0 && !isUpdating;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Maintenance Task Dashboard
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Unified campus maintenance queue with category-specific SOPs & resolution tracking.
          </p>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
        >
          <option className="bg-slate-900" value="ALL">All Categories</option>
          <option className="bg-slate-900" value="NETWORK">Network / IT</option>
          <option className="bg-slate-900" value="ELECTRICAL">Electrical</option>
          <option className="bg-slate-900" value="WATER_SUPPLY">Water Supply</option>
          <option className="bg-slate-900" value="PLUMBING">Plumbing</option>
          <option className="bg-slate-900" value="INFRASTRUCTURE">Infrastructure</option>
          <option className="bg-slate-900" value="SECURITY">Security</option>
          <option className="bg-slate-900" value="LABORATORY">Laboratory</option>
          <option className="bg-slate-900" value="AUDIO_VISUAL">Audio / Visual</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-3 border-b border-white/10 pb-4">
        {(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'HIGH_PRIORITY'] as const).map((t) => {
          const count =
            t === 'OPEN'
              ? categoryFiltered.filter((c) => c.status === 'OPEN').length
              : t === 'IN_PROGRESS'
              ? categoryFiltered.filter((c) => c.status === 'IN_PROGRESS').length
              : t === 'RESOLVED'
              ? categoryFiltered.filter((c) => c.status === 'RESOLVED').length
              : categoryFiltered.filter(
                  (c) => (c.priority === 'HIGH' || c.priority === 'CRITICAL') && c.status !== 'RESOLVED'
                ).length;

          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === t
                  ? 'bg-primary text-primary-foreground shadow-lg'
                  : 'text-muted-foreground hover:bg-white/5 hover:text-white'
              }`}
            >
              {t.replace('_', ' ')}
              <span className="ml-2 px-2 py-0.5 rounded-full bg-black/25 text-xs">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4">
        {filteredTasks.length === 0 ? (
          <div className="bg-card p-14 rounded-3xl border border-white/10 text-center flex flex-col items-center justify-center">
            <CheckCircle size={48} className="text-white/10 mb-4" />
            <p className="text-xl font-medium text-muted-foreground">
              No tasks in this category.
            </p>
          </div>
        ) : (
          filteredTasks.map((c: any) => {
            const locName = c.asset?.location?.name || c.location?.name;
            const resolvedToday =
              c.status === 'RESOLVED' &&
              c.resolvedAt &&
              new Date(c.resolvedAt).toDateString() === new Date().toDateString();

            return (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={c.id}
                className="bg-card border border-white/10 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-lg hover:border-white/20 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      #{c.id.slice(-6).toUpperCase()}
                    </span>
                    <h3 className="font-bold text-lg">{c.title}</h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.priority === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/20'
                          : c.priority === 'HIGH'
                          ? 'bg-orange-500/20 text-orange-400 border border-orange-500/20'
                          : 'bg-white/5 text-white/70 border border-white/10'
                      }`}
                    >
                      {c.priority} PRIORITY
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/20">
                      {c.category}
                    </span>
                    {resolvedToday && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Resolved Today
                      </span>
                    )}
                  </div>

                  <p className="text-muted-foreground text-sm max-w-2xl mb-4 line-clamp-2">
                    {c.description}
                  </p>

                  <div className="flex gap-3 flex-wrap">
                    {c.asset && (
                      <div className="flex items-center gap-2 text-xs font-mono bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-lg text-blue-300">
                        <ServerCrash size={14} /> {c.asset.name}
                      </div>
                    )}
                    {locName && (
                      <div className="flex items-center gap-2 text-xs font-mono bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-white/75">
                        <Building2 size={14} /> {locName}
                      </div>
                    )}
                    {c.cluster && (
                      <div className="flex items-center gap-2 text-xs font-bold bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-lg text-orange-400">
                        <Users size={14} /> ~{c.cluster.affectedStudentsCount} Students Impacted
                      </div>
                    )}
                  </div>

                  {c.status === 'RESOLVED' && c.resolutionNote && (
                    <p className="mt-3 text-xs text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                      <strong>Resolution:</strong> {c.resolutionNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2 shrink-0 w-full md:w-52">
                  {c.status === 'OPEN' && (
                    <>
                      <button
                        disabled={isUpdating}
                        onClick={() => updateStatus(c.id, 'IN_PROGRESS')}
                        className="flex items-center justify-center gap-2 bg-cyan-500 text-slate-950 font-bold px-4 py-3 rounded-xl hover:bg-cyan-400 transition-all shadow-lg shadow-cyan-500/20"
                      >
                        <PlayCircle size={18} /> Start Work
                      </button>
                      <button
                        onClick={() => openResolutionModal(c)}
                        className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-semibold px-4 py-2 rounded-xl transition-all border border-white/10 text-sm"
                      >
                        <ClipboardList size={16} /> View SOP
                      </button>
                    </>
                  )}
                  {c.status === 'IN_PROGRESS' && (
                    <>
                      <button
                        onClick={() => openResolutionModal(c)}
                        className="flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 font-bold px-4 py-3 rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        <CheckCircle size={18} /> SOP & Resolve
                      </button>
                      <button
                        disabled={isUpdating}
                        onClick={() => updateStatus(c.id, 'OPEN')}
                        className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-bold px-4 py-2 rounded-xl transition-all border border-white/10 text-sm"
                      >
                        <PauseCircle size={16} /> Pause Work
                      </button>
                    </>
                  )}
                  {c.status === 'RESOLVED' && (
                    <button
                      onClick={() => openResolutionModal(c)}
                      className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-semibold px-4 py-2.5 rounded-xl transition-all border border-white/10 text-sm"
                    >
                      <ClipboardList size={16} /> Review SOP Record
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Resolution & SOP Checklist Modal */}
      <AnimatePresence>
        {selectedComplaint && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-white/10 w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-black/30">
                <div>
                  <h2 className="text-xl font-bold">Repair SOP Checklist & Resolution</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedComplaint.title} • {selectedComplaint.asset?.name || selectedComplaint.category}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="p-2 hover:bg-white/10 rounded-full bg-white/5 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
                {modalFeedback && (
                  <div
                    className={`p-3 rounded-xl text-sm flex items-center gap-2 border ${
                      modalFeedback.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-red-500/15 border-red-500/30 text-red-300'
                    }`}
                  >
                    {modalFeedback.type === 'success' ? (
                      <CheckCircle size={16} />
                    ) : (
                      <AlertCircle size={16} />
                    )}
                    <span>{modalFeedback.text}</span>
                  </div>
                )}

                {/* SOP Guidance Banner */}
                {sopMeta && (
                  <div className="bg-cyan-500/10 border border-cyan-500/25 rounded-2xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 mb-1">
                      Category SOP Procedure ({selectedComplaint.category})
                    </p>
                    <p className="text-xs text-cyan-100/90 leading-relaxed">{sopMeta.summary}</p>
                  </div>
                )}

                {/* Standard Operating Procedure Checklist */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Standard Operating Procedure ({localChecklist.filter((i) => i.done).length}/
                      {localChecklist.length} Completed)
                    </h4>
                    <button
                      type="button"
                      onClick={saveProgress}
                      disabled={isUpdating}
                      className="text-xs font-bold flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
                    >
                      <Save size={14} /> Save Progress
                    </button>
                  </div>

                  <div className="space-y-2 bg-black/40 p-4 rounded-2xl border border-white/10">
                    {localChecklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleChecklistItem(item.id)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors border text-left ${
                          item.done
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-100'
                            : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/90'
                        }`}
                      >
                        {item.done ? (
                          <CheckSquare size={18} className="text-emerald-400 shrink-0" />
                        ) : (
                          <Square size={18} className="text-muted-foreground shrink-0" />
                        )}
                        <span
                          className={`text-sm font-medium ${
                            item.done ? 'line-through opacity-75' : ''
                          }`}
                        >
                          {item.task}
                        </span>
                      </button>
                    ))}

                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={newStepText}
                        onChange={(e) => setNewStepText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChecklistStep();
                          }
                        }}
                        placeholder="Add custom SOP verification step..."
                        className="flex-1 bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder:text-white/35 outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={handleAddChecklistStep}
                        className="px-3 py-2 rounded-xl bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 text-xs font-bold flex items-center gap-1"
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  </div>
                </div>

                {/* Editable SOP Inspection Notes */}
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    SOP Field Inspection & Diagnostic Notes
                  </label>
                  <textarea
                    value={sopNotes}
                    onChange={(e) => setSopNotes(e.target.value)}
                    placeholder="Record diagnostic measurements, readings, or parts inspected during SOP..."
                    className="w-full bg-black/50 border border-white/15 rounded-2xl p-4 text-sm text-white placeholder:text-white/35 outline-none focus:border-primary h-24 font-medium transition-all"
                  />
                </div>

                {/* Mandatory Resolution Notes */}
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Final Resolution Notes (Required to Resolve)
                  </label>
                  <textarea
                    required
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Detail the exact root cause discovered and fix applied..."
                    className="w-full bg-black/50 border border-white/15 rounded-2xl p-4 text-sm text-white placeholder:text-white/35 outline-none focus:border-primary h-28 font-medium transition-all"
                  />
                  {!allStepsDone && (
                    <p className="text-[11px] text-amber-400 mt-1.5">
                      Complete all SOP checklist items above before marking as resolved.
                    </p>
                  )}
                  {allStepsDone && !resolutionNote.trim() && (
                    <p className="text-[11px] text-amber-400 mt-1.5">
                      Enter Final Resolution Notes to enable Mark as Resolved.
                    </p>
                  )}
                </div>
              </div>

              <div className="p-6 border-t border-white/10 bg-black/30 flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={saveProgress}
                  disabled={isUpdating}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={16} /> Save Progress
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedComplaint(null)}
                    className="px-5 py-2.5 font-bold text-muted-foreground hover:text-white transition-colors"
                  >
                    Close
                  </button>
                  {selectedComplaint.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={!canResolve}
                      onClick={() =>
                        updateStatus(selectedComplaint.id, 'RESOLVED', resolutionNote)
                      }
                      className="bg-emerald-500 text-slate-950 font-bold px-6 py-2.5 rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/20"
                    >
                      Mark as Resolved
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
