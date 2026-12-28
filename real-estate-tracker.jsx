import { useState, useEffect, useMemo } from "react";

const STORE_KEY = "realestate-showings-v1";
const defaultData = { properties: [], nextId: 1 };

async function load() {
  try {
    const item = window.localStorage.getItem(STORE_KEY);
    return item ? JSON.parse(item) : defaultData;
  } catch {
    return defaultData;
  }
}
async function save(d) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(d));
  } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmt$ = (v) => v ? "$" + Number(v).toLocaleString() : "—";
const fmtD = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
const fmtT = (t) => { if (!t) return ""; const [h, m] = t.split(":"); const hr = +h; return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`; };
const today = () => new Date().toISOString().split("T")[0];

const OFFER_STATUS = ["none", "preparing", "submitted", "countered", "accepted", "rejected", "withdrawn"];
const OFFER_COLORS = {
  none: { bg: "#2a2a2a", text: "#666" },
  preparing: { bg: "#3d3520", text: "#c9a050" },
  submitted: { bg: "#1e2d3d", text: "#5a9fd4" },
  countered: { bg: "#3d2f20", text: "#d4845a" },
  accepted: { bg: "#1e3d24", text: "#5ad47a" },
  rejected: { bg: "#3d1e1e", text: "#d45a5a" },
  withdrawn: { bg: "#2a2a2a", text: "#777" },
};
const RATINGS = ["—", "★", "★★", "★★★", "★★★★", "★★★★★"];

export default function RealEstateTracker() {
  const [data, setData] = useState(defaultData);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState("agent");
  const [view, setView] = useState("dashboard");
  const [selId, setSelId] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => { load().then(d => { setData(d); setReady(true); }); }, []);
  useEffect(() => { if (ready) save(data); }, [data, ready]);

  const update = (fn) => setData(prev => { const n = { ...prev, properties: prev.properties.map(p => ({ ...p })) }; fn(n); return n; });
  const prop = selId != null ? data.properties.find(p => p.id === selId) : null;
  const updateProp = (fn) => update(d => { const p = d.properties.find(x => x.id === selId); if (p) fn(p); });

  // Stats
  const totalShowings = data.properties.reduce((s, p) => s + (p.showings || []).length, 0);
  const activeOffers = data.properties.filter(p => ["submitted", "countered", "preparing"].includes(p.offerStatus)).length;
  const avgRating = (() => {
    const all = data.properties.flatMap(p => (p.showings || []).map(s => s.rating).filter(r => r > 0));
    return all.length ? (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1) : "—";
  })();

  const filtered = data.properties.filter(p =>
    p.address?.toLowerCase().includes(search.toLowerCase()) ||
    p.neighborhood?.toLowerCase().includes(search.toLowerCase())
  );

  // New property form
  const emptyProp = { address: "", neighborhood: "", price: "", beds: "", baths: "", sqft: "", type: "Single Family", notes: "", buyerName: "" };
  const [form, setForm] = useState(emptyProp);
  const [showForm, setShowForm] = useState(false);

  const saveProp = () => {
    if (!form.address.trim()) return;
    update(d => {
      d.properties.push({ ...form, id: d.nextId, showings: [], offerStatus: "none", offerAmount: "", offerDate: "", offerNotes: "", favorited: false, createdAt: today() });
      d.nextId++;
    });
    setForm(emptyProp);
    setShowForm(false);
  };

  const deleteProp = (id) => update(d => { d.properties = d.properties.filter(p => p.id !== id); });
  const toggleFav = (id) => update(d => { const p = d.properties.find(x => x.id === id); if (p) p.favorited = !p.favorited; });
  const toggleCompare = (id) => setCompareIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev);

  // Showing form
  const emptyShowing = { date: today(), time: "10:00", rating: 0, feedback: "", agent: "" };
  const [showingForm, setShowingForm] = useState(emptyShowing);

  const addShowing = () => {
    if (!showingForm.date) return;
    updateProp(p => { p.showings = [{ id: uid(), ...showingForm }, ...(p.showings || [])]; });
    setShowingForm(emptyShowing);
  };

  const deleteShowing = (sid) => updateProp(p => { p.showings = (p.showings || []).filter(s => s.id !== sid); });

  const openDetail = (id) => { setSelId(id); setView("detail"); };

  const compProps = compareIds.map(id => data.properties.find(p => p.id === id)).filter(Boolean);

  if (!ready) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0e0e0e", color: "#c9a050", fontFamily: "'DM Sans', sans-serif", gap: 12 }}>
      <div style={{ width: 20, height: 20, border: "2px solid #333", borderTopColor: "#c9a050", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      Loading...
    </div>
  );

  return (
    <div style={S.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        input:focus, textarea:focus, select:focus { border-color: #c9a050 !important; outline: none; box-shadow: 0 0 0 2px rgba(201,160,80,0.15); }
        textarea { resize: vertical; }
        ::placeholder { color: #555; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #111; } ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
        input[type="range"] { -webkit-appearance: none; height: 4px; background: #333; border-radius: 2px; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; background: #c9a050; border-radius: 50%; cursor: pointer; }
      `}</style>

      {/* ── TOP BAR ── */}
      <div style={S.topBar}>
        <div style={S.logoArea}>
          <div style={S.logoMark}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c9a050" strokeWidth="1.5">
              <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" />
            </svg>
          </div>
          <span style={S.logoText}>ESTATELY</span>
          <span style={S.logoDivider} />
          <span style={S.logoSub}>Showing Tracker</span>
        </div>
        <div style={S.topRight}>
          <div style={S.roleToggle}>
            {["agent", "buyer"].map(r => (
              <button key={r} onClick={() => setRole(r)} style={{ ...S.roleBtn, ...(role === r ? S.roleBtnActive : {}) }}>
                {r === "agent" ? "Agent" : "Buyer"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── NAV ── */}
      <div style={S.navBar}>
        {[
          { key: "dashboard", label: "Dashboard" },
          { key: "properties", label: "Properties" },
          { key: "compare", label: `Compare${compareIds.length ? ` (${compareIds.length})` : ""}` },
          { key: "offers", label: "Offers" },
        ].map(n => (
          <button key={n.key} onClick={() => { setView(n.key); setSelId(null); }}
            style={{ ...S.navItem, ...(view === n.key || (n.key === "properties" && view === "detail") ? S.navItemActive : {}) }}>
            {n.label}
          </button>
        ))}
      </div>

      <div style={S.content}>

        {/* ═══ DASHBOARD ═══ */}
        {view === "dashboard" && (
          <div style={S.page}>
            <h1 style={S.heroTitle}>{role === "agent" ? "Your Portfolio" : "Your Home Search"}</h1>
            <p style={S.heroSub}>{role === "agent" ? "Track showings, manage offers, close deals." : "Every showing brings you closer to home."}</p>

            <div style={S.statsRow}>
              {[
                { label: "Properties", value: data.properties.length, accent: "#c9a050" },
                { label: "Showings", value: totalShowings, accent: "#5a9fd4" },
                { label: "Active Offers", value: activeOffers, accent: "#5ad47a" },
                { label: "Avg Rating", value: avgRating, accent: "#d4845a" },
              ].map((s, i) => (
                <div key={i} style={S.statBox}>
                  <div style={{ ...S.statAccent, background: s.accent }} />
                  <div style={S.statNum}>{s.value}</div>
                  <div style={S.statLbl}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={S.sectionBar}>
              <h2 style={S.sectionTitle}>Recent Showings</h2>
            </div>
            {(() => {
              const recent = data.properties.flatMap(p => (p.showings || []).map(s => ({ ...s, address: p.address, propId: p.id }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
              if (!recent.length) return <p style={S.emptyTxt}>No showings logged yet. Add a property to get started.</p>;
              return (
                <div style={S.recentGrid}>
                  {recent.map(s => (
                    <div key={s.id} style={S.recentCard} onClick={() => openDetail(s.propId)}>
                      <div style={S.recentTop}>
                        <span style={S.recentDate}>{fmtD(s.date)}</span>
                        <span style={S.recentStars}>{s.rating > 0 ? RATINGS[s.rating] : "Unrated"}</span>
                      </div>
                      <div style={S.recentAddr}>{s.address}</div>
                      {s.feedback && <div style={S.recentFeedback}>"{s.feedback.slice(0, 80)}{s.feedback.length > 80 ? "..." : ""}"</div>}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* ═══ PROPERTIES ═══ */}
        {view === "properties" && (
          <div style={S.page}>
            <div style={S.pageHead}>
              <div>
                <h1 style={S.pageTitle}>Properties</h1>
                <p style={S.pageSub}>{data.properties.length} listing{data.properties.length !== 1 ? "s" : ""}</p>
              </div>
              <button style={S.goldBtn} onClick={() => setShowForm(!showForm)}>
                {showForm ? "Cancel" : "+ Add Property"}
              </button>
            </div>

            {showForm && (
              <div style={S.formPanel}>
                <div style={S.formGrid3}>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={S.label}>Address *</label>
                    <input style={S.inp} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="123 Main St, City, ST" />
                  </div>
                  <div>
                    <label style={S.label}>Neighborhood</label>
                    <input style={S.inp} value={form.neighborhood} onChange={e => setForm(f => ({ ...f, neighborhood: e.target.value }))} placeholder="Downtown" />
                  </div>
                  <div>
                    <label style={S.label}>List Price</label>
                    <input style={S.inp} type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="450000" />
                  </div>
                  <div>
                    <label style={S.label}>Type</label>
                    <select style={S.inp} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                      {["Single Family", "Condo", "Townhouse", "Multi-Family", "Land", "Commercial"].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>Beds</label>
                    <input style={S.inp} type="number" value={form.beds} onChange={e => setForm(f => ({ ...f, beds: e.target.value }))} placeholder="3" />
                  </div>
                  <div>
                    <label style={S.label}>Baths</label>
                    <input style={S.inp} type="number" value={form.baths} onChange={e => setForm(f => ({ ...f, baths: e.target.value }))} placeholder="2" />
                  </div>
                  <div>
                    <label style={S.label}>Sq Ft</label>
                    <input style={S.inp} type="number" value={form.sqft} onChange={e => setForm(f => ({ ...f, sqft: e.target.value }))} placeholder="1800" />
                  </div>
                  {role === "agent" && (
                    <div>
                      <label style={S.label}>Buyer Name</label>
                      <input style={S.inp} value={form.buyerName} onChange={e => setForm(f => ({ ...f, buyerName: e.target.value }))} placeholder="Client name" />
                    </div>
                  )}
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={S.label}>Notes</label>
                    <textarea style={{ ...S.inp, minHeight: 60 }} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Special details..." />
                  </div>
                </div>
                <div style={{ textAlign: "right", marginTop: 16 }}>
                  <button style={S.goldBtn} onClick={saveProp}>Save Property</button>
                </div>
              </div>
            )}

            <div style={S.searchRow}>
              <input placeholder="Search address or neighborhood..." value={search} onChange={e => setSearch(e.target.value)} style={S.searchInp} />
            </div>

            {filtered.length === 0 && <p style={S.emptyTxt}>No properties yet</p>}
            <div style={S.propGrid}>
              {filtered.map(p => {
                const oc = OFFER_COLORS[p.offerStatus] || OFFER_COLORS.none;
                const lastShowing = (p.showings || []).sort((a, b) => b.date.localeCompare(a.date))[0];
                return (
                  <div key={p.id} style={S.propCard}>
                    <div style={S.propCardTop}>
                      <div style={S.propType}>{p.type}</div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={(e) => { e.stopPropagation(); toggleCompare(p.id); }}
                          style={{ ...S.miniBtn, ...(compareIds.includes(p.id) ? { color: "#c9a050", borderColor: "#c9a050" } : {}) }}>
                          {compareIds.includes(p.id) ? "✓ Compare" : "Compare"}
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); toggleFav(p.id); }}
                          style={{ ...S.miniBtn, color: p.favorited ? "#c9a050" : "#555" }}>
                          {p.favorited ? "★" : "☆"}
                        </button>
                      </div>
                    </div>
                    <div style={{ cursor: "pointer" }} onClick={() => openDetail(p.id)}>
                      <div style={S.propPrice}>{fmt$(p.price)}</div>
                      <div style={S.propAddr}>{p.address}</div>
                      {p.neighborhood && <div style={S.propNbhd}>{p.neighborhood}</div>}
                      <div style={S.propSpecs}>
                        {p.beds && <span>{p.beds} bd</span>}
                        {p.baths && <span>{p.baths} ba</span>}
                        {p.sqft && <span>{Number(p.sqft).toLocaleString()} sqft</span>}
                      </div>
                      <div style={S.propBottom}>
                        <div style={{ ...S.offerPill, background: oc.bg, color: oc.text }}>{p.offerStatus === "none" ? "No Offer" : p.offerStatus}</div>
                        <span style={S.showingCount}>{(p.showings || []).length} showing{(p.showings || []).length !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══ PROPERTY DETAIL ═══ */}
        {view === "detail" && prop && (
          <div style={S.page}>
            <button style={S.backBtn} onClick={() => setView("properties")}>← Back to Properties</button>

            <div style={S.detailHead}>
              <div>
                <div style={S.detailPrice}>{fmt$(prop.price)}</div>
                <h1 style={S.detailAddr}>{prop.address}</h1>
                <div style={S.detailMeta}>
                  {prop.neighborhood && <span>{prop.neighborhood} · </span>}
                  {prop.type}
                  {role === "agent" && prop.buyerName && <span> · Client: {prop.buyerName}</span>}
                </div>
              </div>
              <button style={{ ...S.miniBtn, color: "#d45a5a", borderColor: "#3d1e1e" }} onClick={() => { deleteProp(prop.id); setView("properties"); }}>Delete</button>
            </div>

            <div style={S.specBar}>
              {prop.beds && <div style={S.specItem}><div style={S.specNum}>{prop.beds}</div><div style={S.specLbl}>Beds</div></div>}
              {prop.baths && <div style={S.specItem}><div style={S.specNum}>{prop.baths}</div><div style={S.specLbl}>Baths</div></div>}
              {prop.sqft && <div style={S.specItem}><div style={S.specNum}>{Number(prop.sqft).toLocaleString()}</div><div style={S.specLbl}>Sq Ft</div></div>}
              {prop.price && prop.sqft && <div style={S.specItem}><div style={S.specNum}>{fmt$(Math.round(prop.price / prop.sqft))}</div><div style={S.specLbl}>/ Sq Ft</div></div>}
            </div>

            {prop.notes && <div style={S.notesBox}><span style={{ color: "#777" }}>Notes:</span> {prop.notes}</div>}

            {/* Offer Status */}
            <div style={S.offerSection}>
              <h3 style={S.secHead}>Offer Status</h3>
              <div style={S.offerRow}>
                {OFFER_STATUS.map(s => {
                  const oc = OFFER_COLORS[s];
                  const active = prop.offerStatus === s;
                  return (
                    <button key={s} onClick={() => updateProp(p => { p.offerStatus = s; })}
                      style={{ ...S.offerChip, background: active ? oc.bg : "transparent", color: active ? oc.text : "#555", border: `1px solid ${active ? oc.text + "44" : "#333"}` }}>
                      {s === "none" ? "None" : s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  );
                })}
              </div>
              {prop.offerStatus !== "none" && (
                <div style={S.offerFields}>
                  <div>
                    <label style={S.label}>Offer Amount</label>
                    <input style={S.inp} type="number" value={prop.offerAmount || ""} onChange={e => updateProp(p => { p.offerAmount = e.target.value; })} placeholder="445000" />
                  </div>
                  <div>
                    <label style={S.label}>Offer Date</label>
                    <input style={S.inp} type="date" value={prop.offerDate || ""} onChange={e => updateProp(p => { p.offerDate = e.target.value; })} />
                  </div>
                </div>
              )}
            </div>

            {/* Showings */}
            <div style={S.showingSection}>
              <h3 style={S.secHead}>Showings</h3>
              <div style={S.formPanel}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={S.label}>Date *</label>
                    <input style={S.inp} type="date" value={showingForm.date} onChange={e => setShowingForm(f => ({ ...f, date: e.target.value }))} />
                  </div>
                  <div>
                    <label style={S.label}>Time</label>
                    <input style={S.inp} type="time" value={showingForm.time} onChange={e => setShowingForm(f => ({ ...f, time: e.target.value }))} />
                  </div>
                  <div>
                    <label style={S.label}>Rating</label>
                    <select style={S.inp} value={showingForm.rating} onChange={e => setShowingForm(f => ({ ...f, rating: +e.target.value }))}>
                      {RATINGS.map((r, i) => <option key={i} value={i}>{r}</option>)}
                    </select>
                  </div>
                  {role === "agent" && (
                    <div>
                      <label style={S.label}>Shown To</label>
                      <input style={S.inp} value={showingForm.agent} onChange={e => setShowingForm(f => ({ ...f, agent: e.target.value }))} placeholder="Buyer name" />
                    </div>
                  )}
                  <div style={{ gridColumn: role === "agent" ? "2 / -1" : "1 / -1" }}>
                    <label style={S.label}>Feedback</label>
                    <input style={S.inp} value={showingForm.feedback} onChange={e => setShowingForm(f => ({ ...f, feedback: e.target.value }))} placeholder="First impressions, concerns..." />
                  </div>
                </div>
                <div style={{ textAlign: "right", marginTop: 12 }}>
                  <button style={S.goldBtn} onClick={addShowing}>Log Showing</button>
                </div>
              </div>

              {(prop.showings || []).length === 0 && <p style={S.emptyTxt}>No showings logged</p>}
              {(prop.showings || []).map(s => (
                <div key={s.id} style={S.showingCard}>
                  <div style={S.showingTop}>
                    <span style={S.showingDate}>{fmtD(s.date)} {s.time && `at ${fmtT(s.time)}`}</span>
                    <span style={S.showingStars}>{s.rating > 0 ? RATINGS[s.rating] : "Unrated"}</span>
                    <button style={S.delBtn} onClick={() => deleteShowing(s.id)}>✕</button>
                  </div>
                  {s.agent && <div style={{ fontSize: 13, color: "#777", marginBottom: 4 }}>Shown to: {s.agent}</div>}
                  {s.feedback && <div style={S.showingFeedback}>{s.feedback}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ COMPARE ═══ */}
        {view === "compare" && (
          <div style={S.page}>
            <h1 style={S.pageTitle}>Compare Properties</h1>
            <p style={S.pageSub}>Select up to 4 properties from the Properties tab to compare side by side.</p>

            {compProps.length === 0 && <p style={S.emptyTxt}>No properties selected for comparison. Go to Properties and click "Compare" on cards you want to compare.</p>}

            {compProps.length > 0 && (
              <>
                <div style={{ textAlign: "right", marginBottom: 16 }}>
                  <button style={S.miniBtn} onClick={() => setCompareIds([])}>Clear All</button>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={S.compTable}>
                    <thead>
                      <tr>
                        <th style={S.compTh}></th>
                        {compProps.map(p => (
                          <th key={p.id} style={S.compThProp}>
                            <div style={S.compAddr}>{p.address}</div>
                            <div style={S.compNeighborhood}>{p.neighborhood || "—"}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: "Price", fn: p => fmt$(p.price) },
                        { label: "Type", fn: p => p.type || "—" },
                        { label: "Beds", fn: p => p.beds || "—" },
                        { label: "Baths", fn: p => p.baths || "—" },
                        { label: "Sq Ft", fn: p => p.sqft ? Number(p.sqft).toLocaleString() : "—" },
                        { label: "$/Sq Ft", fn: p => p.price && p.sqft ? fmt$(Math.round(p.price / p.sqft)) : "—" },
                        { label: "Showings", fn: p => (p.showings || []).length },
                        { label: "Avg Rating", fn: p => { const r = (p.showings || []).map(s => s.rating).filter(x => x > 0); return r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) + " ★" : "—"; } },
                        { label: "Offer Status", fn: p => p.offerStatus === "none" ? "—" : p.offerStatus.charAt(0).toUpperCase() + p.offerStatus.slice(1) },
                        { label: "Offer Amount", fn: p => p.offerAmount ? fmt$(p.offerAmount) : "—" },
                      ].map((row, i) => (
                        <tr key={i}>
                          <td style={S.compLabel}>{row.label}</td>
                          {compProps.map(p => <td key={p.id} style={S.compVal}>{row.fn(p)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* ═══ OFFERS ═══ */}
        {view === "offers" && (
          <div style={S.page}>
            <h1 style={S.pageTitle}>Offer Pipeline</h1>
            <p style={S.pageSub}>Track every offer from preparation to close.</p>

            {data.properties.filter(p => p.offerStatus !== "none").length === 0 && (
              <p style={S.emptyTxt}>No active offers. Set an offer status on any property to see it here.</p>
            )}

            <div style={S.pipelineGrid}>
              {["preparing", "submitted", "countered", "accepted", "rejected"].map(status => {
                const oc = OFFER_COLORS[status];
                const props = data.properties.filter(p => p.offerStatus === status);
                return (
                  <div key={status} style={S.pipelineCol}>
                    <div style={{ ...S.pipelineHeader, borderBottomColor: oc.text }}>
                      <span style={{ color: oc.text, fontWeight: 700, textTransform: "uppercase", fontSize: 11, letterSpacing: "1px" }}>{status}</span>
                      <span style={S.pipelineCount}>{props.length}</span>
                    </div>
                    {props.map(p => (
                      <div key={p.id} style={S.pipelineCard} onClick={() => openDetail(p.id)}>
                        <div style={S.pipelinePrice}>{fmt$(p.price)}</div>
                        <div style={S.pipelineAddr}>{p.address}</div>
                        {p.offerAmount && <div style={S.pipelineOffer}>Offer: {fmt$(p.offerAmount)}</div>}
                        {p.offerDate && <div style={{ fontSize: 11, color: "#666" }}>{fmtD(p.offerDate)}</div>}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════ STYLES ══════════════ */
const S = {
  root: { fontFamily: "'DM Sans', sans-serif", background: "#0e0e0e", color: "#e5e0d8", minHeight: "100vh" },

  /* Top bar */
  topBar: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 32px", borderBottom: "1px solid #1e1e1e" },
  logoArea: { display: "flex", alignItems: "center", gap: 12 },
  logoMark: { width: 38, height: 38, borderRadius: 10, border: "1px solid #2a2a2a", display: "flex", alignItems: "center", justifyContent: "center", background: "#161616" },
  logoText: { fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700, color: "#fff", letterSpacing: "2px" },
  logoDivider: { width: 1, height: 20, background: "#333", margin: "0 4px" },
  logoSub: { fontSize: 11, color: "#666", textTransform: "uppercase", letterSpacing: "1.5px" },
  topRight: { display: "flex", alignItems: "center", gap: 16 },
  roleToggle: { display: "flex", background: "#161616", borderRadius: 8, border: "1px solid #2a2a2a", overflow: "hidden" },
  roleBtn: { padding: "8px 18px", border: "none", background: "transparent", color: "#666", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" },
  roleBtnActive: { background: "#c9a050", color: "#0e0e0e", fontWeight: 700 },

  /* Nav */
  navBar: { display: "flex", gap: 0, padding: "0 32px", borderBottom: "1px solid #1e1e1e" },
  navItem: { padding: "14px 20px", border: "none", background: "none", color: "#666", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", borderBottom: "2px solid transparent", transition: "all 0.15s" },
  navItemActive: { color: "#c9a050", borderBottomColor: "#c9a050" },

  content: { overflowY: "auto", maxHeight: "calc(100vh - 105px)" },
  page: { padding: "32px 36px 48px", maxWidth: 1000, margin: "0 auto", animation: "fadeUp 0.3s ease" },

  /* Hero / Dashboard */
  heroTitle: { fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 700, color: "#fff", margin: 0 },
  heroSub: { color: "#777", fontSize: 15, marginTop: 6 },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, margin: "28px 0 36px" },
  statBox: { background: "#161616", border: "1px solid #222", borderRadius: 14, padding: "20px 18px", position: "relative" },
  statAccent: { width: 32, height: 3, borderRadius: 2, marginBottom: 14 },
  statNum: { fontFamily: "'Playfair Display', serif", fontSize: 34, fontWeight: 700, color: "#fff", lineHeight: 1 },
  statLbl: { fontSize: 12, color: "#666", marginTop: 6, textTransform: "uppercase", letterSpacing: "0.8px" },

  sectionBar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  sectionTitle: { fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 600, color: "#fff", margin: 0 },

  recentGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 },
  recentCard: { background: "#161616", border: "1px solid #222", borderRadius: 12, padding: "16px 18px", cursor: "pointer", transition: "border-color 0.15s" },
  recentTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  recentDate: { fontSize: 12, color: "#777" },
  recentStars: { fontSize: 13, color: "#c9a050" },
  recentAddr: { fontWeight: 600, fontSize: 14, color: "#e5e0d8", marginBottom: 4 },
  recentFeedback: { fontSize: 13, color: "#777", fontStyle: "italic", lineHeight: 1.5 },

  /* Page */
  pageHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  pageTitle: { fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, color: "#fff", margin: 0 },
  pageSub: { fontSize: 14, color: "#666", marginTop: 4 },

  /* Form */
  formPanel: { background: "#161616", border: "1px solid #222", borderRadius: 14, padding: 24, marginBottom: 20 },
  formGrid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 },
  label: { display: "block", fontSize: 11, fontWeight: 600, color: "#777", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: 6 },
  inp: { width: "100%", boxSizing: "border-box", padding: "10px 14px", fontSize: 14, border: "1px solid #2a2a2a", borderRadius: 8, background: "#0e0e0e", color: "#e5e0d8", fontFamily: "inherit" },

  /* Search */
  searchRow: { marginBottom: 20 },
  searchInp: { width: "100%", boxSizing: "border-box", padding: "12px 18px", fontSize: 14, border: "1px solid #222", borderRadius: 10, background: "#161616", color: "#e5e0d8", fontFamily: "inherit" },

  /* Property grid */
  propGrid: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 },
  propCard: { background: "#161616", border: "1px solid #222", borderRadius: 14, padding: "18px 20px", transition: "border-color 0.2s" },
  propCardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  propType: { fontSize: 11, color: "#777", textTransform: "uppercase", letterSpacing: "0.8px" },
  propPrice: { fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: "#fff", marginBottom: 4 },
  propAddr: { fontSize: 14, fontWeight: 500, color: "#ccc", marginBottom: 2 },
  propNbhd: { fontSize: 12, color: "#666", marginBottom: 10 },
  propSpecs: { display: "flex", gap: 14, fontSize: 13, color: "#888", marginBottom: 14 },
  propBottom: { display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #222", paddingTop: 12 },
  offerPill: { fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 6, textTransform: "capitalize" },
  showingCount: { fontSize: 12, color: "#555" },

  /* Buttons */
  goldBtn: { padding: "10px 22px", fontSize: 13, fontWeight: 700, border: "none", borderRadius: 8, background: "#c9a050", color: "#0e0e0e", cursor: "pointer", fontFamily: "inherit", letterSpacing: "0.3px" },
  miniBtn: { padding: "5px 12px", fontSize: 11, fontWeight: 600, border: "1px solid #333", borderRadius: 6, background: "transparent", color: "#777", cursor: "pointer", fontFamily: "inherit" },
  backBtn: { background: "none", border: "none", color: "#777", fontSize: 13, cursor: "pointer", padding: 0, marginBottom: 20, fontFamily: "inherit" },
  delBtn: { background: "none", border: "none", color: "#555", fontSize: 14, cursor: "pointer", padding: "2px 6px" },

  /* Detail */
  detailHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  detailPrice: { fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 800, color: "#c9a050" },
  detailAddr: { fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 600, color: "#fff", margin: "4px 0 0" },
  detailMeta: { fontSize: 14, color: "#777", marginTop: 4 },

  specBar: { display: "flex", gap: 20, padding: "20px 0", borderTop: "1px solid #222", borderBottom: "1px solid #222", marginBottom: 24 },
  specItem: { textAlign: "center", minWidth: 80 },
  specNum: { fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, color: "#fff" },
  specLbl: { fontSize: 11, color: "#666", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: 2 },

  notesBox: { background: "#161616", border: "1px solid #222", borderRadius: 10, padding: "14px 18px", fontSize: 14, color: "#aaa", marginBottom: 24, lineHeight: 1.6 },

  /* Offer */
  offerSection: { marginBottom: 32 },
  secHead: { fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 600, color: "#fff", marginBottom: 14 },
  offerRow: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  offerChip: { padding: "6px 14px", fontSize: 12, fontWeight: 600, borderRadius: 8, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" },
  offerFields: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 12 },

  /* Showings */
  showingSection: { marginBottom: 32 },
  showingCard: { background: "#161616", border: "1px solid #222", borderRadius: 12, padding: "14px 18px", marginBottom: 10 },
  showingTop: { display: "flex", alignItems: "center", gap: 12, marginBottom: 6 },
  showingDate: { fontWeight: 600, fontSize: 13, color: "#ccc" },
  showingStars: { fontSize: 13, color: "#c9a050", marginLeft: "auto" },
  showingFeedback: { fontSize: 14, color: "#999", lineHeight: 1.6 },

  /* Compare */
  compTable: { width: "100%", borderCollapse: "collapse", background: "#161616", borderRadius: 14, overflow: "hidden", border: "1px solid #222" },
  compTh: { padding: "16px 18px", textAlign: "left", borderBottom: "1px solid #222", fontSize: 13, color: "#777" },
  compThProp: { padding: "16px 18px", textAlign: "center", borderBottom: "1px solid #222", minWidth: 180 },
  compAddr: { fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 2 },
  compNeighborhood: { fontSize: 12, color: "#666" },
  compLabel: { padding: "12px 18px", fontSize: 13, color: "#777", fontWeight: 600, borderBottom: "1px solid #1e1e1e", textTransform: "uppercase", letterSpacing: "0.5px" },
  compVal: { padding: "12px 18px", fontSize: 14, color: "#e5e0d8", textAlign: "center", borderBottom: "1px solid #1e1e1e" },

  /* Pipeline */
  pipelineGrid: { display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginTop: 24 },
  pipelineCol: { minHeight: 200 },
  pipelineHeader: { borderBottom: "2px solid", paddingBottom: 10, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" },
  pipelineCount: { fontSize: 12, color: "#555", background: "#222", borderRadius: 10, padding: "2px 8px" },
  pipelineCard: { background: "#161616", border: "1px solid #222", borderRadius: 10, padding: "14px 16px", marginBottom: 8, cursor: "pointer", transition: "border-color 0.15s" },
  pipelinePrice: { fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: "#fff" },
  pipelineAddr: { fontSize: 12, color: "#888", marginTop: 4, marginBottom: 4 },
  pipelineOffer: { fontSize: 12, color: "#c9a050", fontWeight: 600 },

  emptyTxt: { textAlign: "center", color: "#555", fontSize: 14, padding: "40px 0" },
};
