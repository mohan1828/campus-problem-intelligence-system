import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';
import { apiFetch, API_URL } from '../lib/api';
import { Camera, X, CheckCircle, Cpu, User, AlertCircle, Loader2 } from 'lucide-react';

export default function StudentPortal() {
  const { user, locations, assets, complaints, fetchGlobalState } = useStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('NETWORK');
  const [priority, setPriority] = useState('MEDIUM');
  const [locId, setLocId] = useState('');
  const [assetId, setAssetId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Smart Assistant State
  const [analysis, setAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.userId === user?.id),
    [complaints, user?.id]
  );

  // Smart Assistant Debounced Trigger
  useEffect(() => {
    const text = `${title} ${desc}`.trim();
    if (text.length < 10) {
      setAnalysis(null);
      return;
    }

    const timer = setTimeout(async () => {
      setAnalyzing(true);
      try {
        const data = await apiFetch('/api/complaints/analyze', {
          method: 'POST',
          body: JSON.stringify({ text, locationId: locId || undefined }),
        });
        setAnalysis(data);
        if (data?.category && !assetId) {
          setCategory(data.category);
        }
      } catch (e) {
        console.error('Smart analysis failed:', e);
      } finally {
        setAnalyzing(false);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [title, desc, locId]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Dynamic Filtering: filter by selected location & category
  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (locId && a.locationId !== locId) return false;
      if (category && a.type !== category) return false;
      return true;
    });
  }, [assets, locId, category]);

  // Reset asset selection if it no longer matches current filters
  useEffect(() => {
    if (assetId && !filteredAssets.some((a) => a.id === assetId)) {
      setAssetId('');
    }
  }, [filteredAssets, assetId]);

  const handleSelectSuggestedAsset = (a: any) => {
    if (a.locationId) setLocId(a.locationId);
    if (a.type) setCategory(a.type);
    setAssetId(a.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (!title.trim() || !desc.trim() || !locId || !category) {
      setSubmitError('Please fill in title, description, category, and location.');
      return;
    }

    if (filteredAssets.length > 0 && !assetId) {
      setSubmitError('Please select the affected asset from the dropdown.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', desc.trim());
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('locationId', locId);
      if (assetId) formData.append('assetId', assetId);
      if (user?.id) formData.append('userId', user.id);
      if (image) formData.append('image', image);

      await apiFetch('/api/complaints', {
        method: 'POST',
        body: formData,
      });

      await fetchGlobalState();
      setTitle('');
      setDesc('');
      setLocId('');
      setAssetId('');
      setImage(null);
      setImagePreview('');
      setAnalysis(null);
      setSubmitSuccess('Complaint submitted and analyzed by the Intelligence Engine.');
    } catch (error: any) {
      setSubmitError(error?.message || 'Failed to submit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLocationName = (c: any) =>
    c.asset?.location?.name || c.location?.name || 'Campus';

  return (
    <div className="max-w-7xl mx-auto flex flex-col xl:flex-row gap-8">
      {/* Submit Form Area */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="bg-card border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

          <h2 className="text-2xl sm:text-3xl font-bold mb-2">Submit New Report</h2>
          <p className="text-muted-foreground mb-6 text-sm sm:text-base">
            Report campus infrastructure issues. Our Smart Assistant categorizes and traces potential root causes.
          </p>

          {submitError && (
            <div className="mb-6 bg-red-500/15 border border-red-500/40 text-red-300 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {submitSuccess && (
            <div className="mb-6 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <CheckCircle size={16} className="shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}

          <form className="space-y-6 relative z-10" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Issue Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  type="text"
                  placeholder="e.g., WiFi network is slow in ECE Lab Complex"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white placeholder:text-white/30 outline-none focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Detailed Description
                </label>
                <textarea
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Describe what happened, when it started, and who is affected..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white placeholder:text-white/30 outline-none focus:border-primary transition-all font-medium h-32"
                />
              </div>

              {/* Dynamic Dropdowns */}
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Category
                </label>
                <select
                  required
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setAssetId('');
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-primary transition-all font-medium"
                >
                  <option className="bg-slate-900" value="">
                    Select Category
                  </option>
                  <option className="bg-slate-900" value="NETWORK">
                    Network / IT
                  </option>
                  <option className="bg-slate-900" value="ELECTRICAL">
                    Electrical
                  </option>
                  <option className="bg-slate-900" value="WATER_SUPPLY">
                    Water Supply
                  </option>
                  <option className="bg-slate-900" value="PLUMBING">
                    Plumbing
                  </option>
                  <option className="bg-slate-900" value="INFRASTRUCTURE">
                    Infrastructure
                  </option>
                  <option className="bg-slate-900" value="SECURITY">
                    Security
                  </option>
                  <option className="bg-slate-900" value="LABORATORY">
                    Laboratory
                  </option>
                  <option className="bg-slate-900" value="AUDIO_VISUAL">
                    Audio / Visual
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Priority
                </label>
                <select
                  required
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-primary transition-all font-medium"
                >
                  <option className="bg-slate-900" value="LOW">
                    Low
                  </option>
                  <option className="bg-slate-900" value="MEDIUM">
                    Medium
                  </option>
                  <option className="bg-slate-900" value="HIGH">
                    High
                  </option>
                  <option className="bg-slate-900" value="CRITICAL">
                    Critical
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Location
                </label>
                <select
                  required
                  value={locId}
                  onChange={(e) => {
                    setLocId(e.target.value);
                    setAssetId('');
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-primary transition-all font-medium"
                >
                  <option className="bg-slate-900" value="">
                    Select Location
                  </option>
                  {locations.map((l) => (
                    <option className="bg-slate-900" key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Affected Asset
                </label>
                <select
                  required={filteredAssets.length > 0}
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-primary transition-all font-medium"
                >
                  <option className="bg-slate-900" value="">
                    {!category
                      ? 'Select Category First'
                      : !locId
                      ? `Select Asset (${filteredAssets.length} across campus)`
                      : filteredAssets.length === 0
                      ? 'No assets in this category at selected location'
                      : `Select Asset (${filteredAssets.length} available)`}
                  </option>
                  {filteredAssets.map((a) => (
                    <option className="bg-slate-900" key={a.id} value={a.id}>
                      {locId ? a.name : `${a.name} (${a.location?.name || 'Campus'})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Evidence Photo (Optional)
                </label>
                <div className="flex items-center gap-4 bg-black/20 p-4 border border-white/5 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 px-6 py-3 rounded-xl transition-all font-bold text-sm shadow-lg shadow-primary/10">
                    <Camera size={18} /> Upload Image
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                  {imagePreview && (
                    <div className="relative group">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-16 w-16 object-cover rounded-lg border border-white/20 shadow-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImage(null);
                          setImagePreview('');
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 shadow-lg"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-lg py-4 rounded-xl hover:from-emerald-400 hover:to-cyan-400 transition-all shadow-xl shadow-cyan-500/20 mt-4 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> Submitting Report...
                </>
              ) : (
                'Submit Report'
              )}
            </button>
          </form>
        </div>

        {/* Smart Assistant UI */}
        <AnimatePresence>
          {(analysis || analyzing) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-cyan-500/10 border border-cyan-500/30 rounded-3xl p-6 shadow-xl relative overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-cyan-500/20 rounded-lg">
                  <Cpu size={20} className="text-cyan-400" />
                </div>
                <h3 className="text-lg font-bold text-cyan-100">Smart Complaint Assistant</h3>
                {analyzing && (
                  <span className="ml-auto text-xs text-cyan-400 animate-pulse">
                    Analyzing text...
                  </span>
                )}
              </div>

              {!analyzing && analysis && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {analysis.category && (
                    <div className="bg-black/30 p-4 rounded-xl border border-white/5">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">
                        Detected Category
                      </p>
                      <p className="text-sm font-bold text-emerald-400">{analysis.category}</p>
                    </div>
                  )}
                  {analysis.potentialRootCause && (
                    <div className="bg-black/30 p-4 rounded-xl border border-white/5">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">
                        AI Potential Root Cause
                      </p>
                      <p className="text-sm font-bold text-orange-400">
                        {analysis.potentialRootCause}
                      </p>
                    </div>
                  )}
                  {analysis.assets?.length > 0 && (
                    <div className="sm:col-span-2 bg-black/30 p-4 rounded-xl border border-white/5">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-2">
                        Suggested Assets (Click to Select)
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        {analysis.assets.map((a: any) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => handleSelectSuggestedAsset(a)}
                            className={`text-xs border px-3 py-1.5 rounded-lg transition-colors ${
                              assetId === a.id
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/30'
                            }`}
                          >
                            {a.name}
                            {a.location?.name ? ` • ${a.location.name}` : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.similar?.length > 0 && (
                    <div className="sm:col-span-2 bg-black/30 p-4 rounded-xl border border-white/5">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-2">
                        Similar Reported Issues ({analysis.similar.length})
                      </p>
                      <div className="space-y-2">
                        {analysis.similar.map((s: any) => (
                          <div
                            key={s.id}
                            className="text-xs bg-white/5 p-2 rounded border border-white/5 text-white/75 truncate"
                          >
                            • {s.title} ({s.status})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* History Panel */}
      <div className="w-full xl:w-[440px] flex flex-col xl:h-[calc(100vh-8rem)]">
        <h3 className="font-bold text-xl mb-4 px-2">My History ({myComplaints.length})</h3>
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
          {myComplaints.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 bg-card border border-white/10 rounded-3xl">
              <p className="text-muted-foreground font-medium">No reports submitted yet.</p>
            </div>
          ) : (
            myComplaints.map((c: any) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-white/10 rounded-2xl overflow-hidden cursor-pointer hover:border-white/20 hover:bg-white/5 transition-all shadow-lg group"
                onClick={() => setSelectedComplaint(c)}
              >
                <div className="p-5 flex justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm truncate">{c.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {getLocationName(c)} • {c.asset?.name || c.category}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-bold shrink-0 shadow-inner ${
                      c.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                        : c.status === 'IN_PROGRESS'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/20'
                        : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/20'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Complaint Details Modal */}
      <AnimatePresence>
        {selectedComplaint && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card border border-white/10 w-full max-w-4xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-start bg-black/20">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        selectedComplaint.status === 'RESOLVED'
                          ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                          : selectedComplaint.status === 'IN_PROGRESS'
                          ? 'bg-cyan-500/20 border-cyan-500/30 text-cyan-400'
                          : 'bg-yellow-500/20 border-yellow-500/30 text-yellow-400'
                      }`}
                    >
                      {selectedComplaint.status}
                    </span>
                    <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-muted-foreground">
                      {selectedComplaint.priority} PRIORITY
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-white">{selectedComplaint.title}</h2>
                  <p className="text-xs font-mono text-muted-foreground mt-2">
                    Ticket #{selectedComplaint.id.slice(-8).toUpperCase()}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors bg-white/5"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-8">
                {/* Left Col: Info */}
                <div className="flex-1 space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                      Description
                    </h4>
                    <p className="bg-black/40 p-4 rounded-2xl text-sm border border-white/5 text-white/90 leading-relaxed">
                      {selectedComplaint.description}
                    </p>
                  </div>

                  {(selectedComplaint.asset || selectedComplaint.location) && (
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        Infrastructure Context
                      </h4>
                      <div className="bg-black/40 border border-white/5 p-4 rounded-2xl grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-1">Affected Asset</p>
                          <p className="font-bold text-sm text-cyan-400">
                            {selectedComplaint.asset?.name || selectedComplaint.category}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-1">Location</p>
                          <p className="font-bold text-sm text-white/80">
                            {getLocationName(selectedComplaint)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedComplaint.imageUrl && (
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        Evidence Image
                      </h4>
                      <img
                        src={
                          selectedComplaint.imageUrl.startsWith('/')
                            ? `${API_URL}${selectedComplaint.imageUrl}`
                            : selectedComplaint.imageUrl
                        }
                        alt="Evidence"
                        className="rounded-2xl border border-white/10 max-h-64 object-cover shadow-lg w-full"
                      />
                    </div>
                  )}

                  {selectedComplaint.status === 'RESOLVED' && (
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        Resolution Notes
                      </h4>
                      <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-2xl">
                        <p className="text-sm text-emerald-100/90 leading-relaxed">
                          {selectedComplaint.resolutionNote || 'Resolved by maintenance team.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Col: Timeline & Intelligence */}
                <div className="w-full lg:w-80 space-y-6">
                  <div className="bg-black/40 border border-white/5 rounded-2xl p-6">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                      Resolution Timeline
                    </h4>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle size={16} className="text-primary mt-0.5 shrink-0" />
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex-1">
                          <p className="text-xs font-bold">Submitted</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {new Date(selectedComplaint.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <User
                          size={16}
                          className={`mt-0.5 shrink-0 ${
                            selectedComplaint.status !== 'OPEN'
                              ? 'text-cyan-400'
                              : 'text-muted-foreground'
                          }`}
                        />
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex-1">
                          <p className="text-xs font-bold">Assigned / In Progress</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {selectedComplaint.status !== 'OPEN'
                              ? 'Maintenance team engaged'
                              : 'Awaiting staff pickup'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <CheckCircle
                          size={16}
                          className={`mt-0.5 shrink-0 ${
                            selectedComplaint.status === 'RESOLVED'
                              ? 'text-emerald-400'
                              : 'text-muted-foreground'
                          }`}
                        />
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex-1">
                          <p className="text-xs font-bold">Resolved</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {selectedComplaint.resolvedAt
                              ? new Date(selectedComplaint.resolvedAt).toLocaleString()
                              : 'Pending resolution'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {selectedComplaint.cluster && (
                    <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-6">
                      <h4 className="text-xs font-bold text-orange-400/80 uppercase tracking-wider mb-2">
                        Root Cause Analysis
                      </h4>
                      <p className="text-sm text-orange-200/90 leading-relaxed mb-3">
                        Linked to infrastructure cluster:{' '}
                        <strong className="text-orange-400">
                          {selectedComplaint.asset?.name || selectedComplaint.category}
                        </strong>
                        .
                      </p>
                      <div className="bg-black/30 p-3 rounded-xl border border-orange-500/10">
                        <p className="text-[10px] text-orange-400/60 uppercase font-bold mb-1">
                          Estimated Impact Radius
                        </p>
                        <p className="text-sm font-bold text-white">
                          ~{selectedComplaint.cluster.affectedStudentsCount} Students Affected
                        </p>
                      </div>
                    </div>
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
