import { AcademicRecordTable } from "./AcademicRecordTable";
import { AcademicArchiveDialog } from "./AcademicArchiveDialog";
import { AcademicEditorDialog } from "./AcademicEditorDialog";
import { academicNavigationAllowed } from "../../../layouts/academic-navigation.js";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { Plus, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../../api/client";
import { guidance, message, modules, references, singular, typeLabels, types } from "../model/academic-config.js";
import { sectionClassOptions, sectionListParams } from "../model/section-display.js";

async function allAcademicRecords(base, resource, status = "active") {
  const records = [];
  for (let page = 1; ; page++) {
    const { data } = await api.get(`${base}/${resource}`, { params: { status, limit: 100, page } });
    records.push(...data.items);
    if (page >= data.meta.totalPages) return records;
  }
}

export function AcademicWorkspace({ instituteId, membership }) {
  const [params, setParams] = useSearchParams();
  const tab = Object.hasOwn(modules, params.get("tab")) ? params.get("tab") : "academic-sessions";
  const setTab = value => setParams({tab:value});
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(null);
  const [options, setOptions] = useState({});
  const [mapping, setMapping] = useState(null);
  const [categoryModule, setCategoryModule] = useState("COURSE");
  const [categoryLevel, setCategoryLevel] = useState("root");
  const [confirmation,setConfirmation]=useState(null);
  const [sectionSession, setSectionSession] = useState("");
  const [sectionClass, setSectionClass] = useState("");
  const [sectionReferences, setSectionReferences] = useState({ classes: [], sessions: [], loading: true, error: "" });

  const [academicContext,setAcademicContext]=useState(null);
  const [contextError,setContextError]=useState(false);
  useEffect(()=>{let live=true;setAcademicContext(null);setContextError(false);api.get(`/institutes/${instituteId}/operations/context`).then(r=>{if(live)setAcademicContext(r.data)}).catch(()=>{if(live)setContextError(true)});return()=>{live=false};},[instituteId,revision]);
  const restricted=['classes','sections','courses','batches'].includes(tab)&&!academicNavigationAllowed(academicContext,tab);
  const config = modules[tab];
  const closeForm = ()=>{setForm(null);setMapping(null);};
  function navigateTab(key){if(!Object.hasOwn(modules,key))return false;if(key!==tab){setTab(key);setPage(1);setSearch("");setStatus("all");setItems([]);setTotal(0);setLoading(true);setNotice("");}return true;}

  const base = `/institutes/${instituteId}/academics`;
  const refresh = () => setRevision(v => v + 1);
  const changeSectionSession = value => { setSectionSession(value); setSectionClass(""); setPage(1); };
  const changeSectionClass = value => { setSectionClass(value); setPage(1); };
  const resetFilters = () => { setSearch(""); setStatus("all"); setPage(1); setSectionSession(""); setSectionClass(""); };

  useEffect(() => {
    if (tab !== "sections") return;
    let cancelled = false;
    setSectionReferences(previous => ({ ...previous, loading: true, error: "" }));
    Promise.all([allAcademicRecords(base, "classes", "all"), allAcademicRecords(base, "academic-sessions", "all")])
      .then(([classes, sessions]) => {
        if (!cancelled) setSectionReferences({ classes, sessions, loading: false, error: "" });
      })
      .catch(e => {
        if (!cancelled) setSectionReferences({ classes: [], sessions: [], loading: false, error: message(e) });
      });
    return () => { cancelled = true; };
  }, [base, tab, revision]);

  const sectionFilters = tab === "sections" ? {
    sessionId: sectionSession, classId: sectionClass,
    sessions: sectionReferences.sessions,
    classes: sectionClassOptions(sectionReferences.classes, sectionReferences.sessions, sectionSession),
    activeClasses: sectionClassOptions(sectionReferences.classes, sectionReferences.sessions, sectionSession, true).length,
    loading: sectionReferences.loading, error: sectionReferences.error,
    onSessionChange: changeSectionSession, onClassChange: changeSectionClass,
  } : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`${base}/${tab}`, {
          params: { page, limit: 20, search, status,
            ...(tab === "categories" ? { type: categoryModule } : {}),
            ...(tab === "sections" ? sectionListParams(sectionSession, sectionClass) : {}) }
        });

        if (!cancelled) {
          if (page > 1 && page > Math.max(1, data.meta.totalPages)) {
            setPage(Math.max(1, data.meta.totalPages));
            return;
          }
          setItems(data.items);
          setTotal(data.meta.total);
          setPages(Math.max(1, data.meta.totalPages));
        }
      } catch (e) {
        if (!cancelled) {
          setItems([]);
          setTotal(0);
          setPages(1);
          setError(message(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [base, tab, page, search, status, revision, categoryModule, sectionSession, sectionClass]);

  const allActive = resource => allAcademicRecords(base, resource);

  async function openForm(record = null, level = "root") {
    setCategoryLevel(record?.parentId ? "sub" : level);
    setNotice("");
    setSaving(true);
    setError("");
    setModalError("");

    try {
      const lookup = {};

      for (const field of config.fields) {
        if (references[field] &&
            !(record && config.immutable?.includes(field))) {
          if (tab === "sections" && field === "classId") {
            const [classes, sessions] = await Promise.all([allActive("classes"), allActive("academic-sessions")]);
            lookup[field] = sectionClassOptions(classes, sessions, "", true);
          } else {
            lookup[field] = (await allActive(references[field])).filter(r=>field!=="categoryId" || r.type==="COURSE");
          }
        }
      }

      setOptions(lookup);

      const values = {};

      for (const field of ["name", "code", ...config.fields]) {
        const value = record?.[field] ?? "";
        values[field] = field.endsWith("Date")
          ? String(value).slice(0, 10)
          : value;
      }



      if (tab === "categories" && !record) values.type = categoryModule;
      if (!record && tab === "sections" && lookup.classId?.some(item => item.id === sectionClass)) values.classId = sectionClass;
      setForm({ id: record?.id, values, ...(tab === "sections" && record ? { sectionRecord: record } : {}) });
    } catch (e) {
      setError(message(e));
    } finally {
      setSaving(false);
    }
  }

  function change(field, value) {
    setForm(previous => ({
      ...previous,
      values: {
        ...previous.values,
        [field]: value,
        ...(field === "type" ? { parentId: "" } : {})
      }
    }));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setModalError("");

    try {
      if (form.values.startDate && form.values.endDate && form.values.endDate <= form.values.startDate) throw new Error("End date must be after start date.");
      const payload = {};

      for (const [field, value] of Object.entries(form.values)) {
        if ((form.id && config.immutable?.includes(field)) || field === "code") continue;

        if (field.endsWith("Date")) {
          payload[field] = new Date(value).toISOString();
        } else if (["capacity", "durationDays"].includes(field)) {
          payload[field] = value === "" ? null : Number(value);
        } else if (["description", "parentId", "categoryId"].includes(field)) {
          payload[field] = value || null;
        } else {
          payload[field] = value;
        }
      }

      if (form.id) {
        await api.patch(`${base}/${tab}/${form.id}`, payload);
      } else {
        await api.post(`${base}/${tab}`, payload);
      }

      setNotice(`${singular[tab]} ${form.id ? "updated" : "created"} successfully.`);
      setForm(null);
      refresh();
    } catch (e) {
      setModalError(message(e));
    } finally {
      setSaving(false);
    }
  }

  async function changeRecordStatus(record) {
    const closing = tab === "academic-sessions";
    const activating = !closing && !record.active;

    setSaving(true);
    setError("");
    setModalError("");
    setNotice("");

    try {
      const url = `${base}/${tab}/${record.id}`;

      if (closing) await api.post(`${url}/close`);
      else if (activating) await api.post(`${url}/activate`);
      else await api.delete(url);

      setConfirmation(null);
      setNotice(`${record.name} ${closing ? "closed" : activating ? "activated" : "deactivated"} successfully.`);
      refresh();
    } catch (e) {
      setModalError(message(e));
    } finally {
      setSaving(false);
    }
  }

  async function openMapping(record) {
    setSaving(true);
    setError("");
    setModalError("");

    try {
      const [subjects, response] = await Promise.all([
        allActive("subjects"),
        api.get(`${base}/${tab}/${record.id}/subjects`)
      ]);

      setMapping({
        record,
        subjects,
        ids: response.data.items.map(item => item.subject.id)
      });
    } catch (e) {
      setError(message(e));
    } finally {
      setSaving(false);
    }
  }

  async function saveMapping(event) {
    event.preventDefault();
    setSaving(true);
    setModalError("");

    try {
      await api.put(
        `${base}/${tab}/${mapping.record.id}/subjects`,
        { subjectIds: mapping.ids }
      );

      setMapping(null);
      refresh();
    } catch (e) {
      setModalError(message(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <InstituteShell instituteId={instituteId} membership={membership} active={tab} busy={saving} onNavigate={navigateTab}>
        <header className="edu-ws-page-head">
          <div><h1>{config.title}</h1><p>{guidance[tab]}</p></div>
          <div className="edu-ws-page-actions">
            {tab === "categories" && <button disabled={saving} onClick={()=>openForm(null,"sub")} className="edu-ws-secondary"><Plus size={16}/> Create subcategory</button>}
            <button disabled={saving||restricted} onClick={()=>openForm()} className="edu-ws-primary"><Plus size={17}/> Create {singular[tab]}</button>
          </div>
        </header>
        {['batches','classes','sections','courses'].includes(tab)&&<section className="edu-ws-info"><Info size={19}/><div><strong>Before you begin</strong><p>{{batches:"A batch requires an active course and an open academic session.",classes:"A class belongs to an existing academic session.",sections:"Each section belongs to a class and its academic session. Filter by class or session to manage the correct group.",courses:"Course categories are optional. After saving a course, add its curriculum and materials in Learning content."}[tab]}</p><div className="edu-ws-info-links">{({batches:[['courses','Manage courses'],['academic-sessions','Manage sessions']],classes:[['academic-sessions','Manage sessions']],sections:[['classes','Manage classes']],courses:[['categories','Manage categories']]})[tab].map(([key,label])=><button key={key} disabled={saving} onClick={()=>navigateTab(key)}>{label} →</button>)}</div></div></section>}
        {restricted&&<p role="status" className="edu-ws-info">{contextError?"Unable to verify academic configuration. Refresh before creating records.":academicContext?"Existing records are retained for reference. New records of this type are not available in this institution’s academic mode.":"Checking academic configuration…"}</p>}
        {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
        {error && <p role="alert"
          className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </p>}

        {tab === "categories" && <section className="edu-category-picker" aria-label="Choose category module"><strong>Choose the module to organize</strong><p>Categories group records. Subcategories are optional and belong to a main category.</p><div className="edu-category-tabs">{types.map(type=><button type="button" key={type} aria-pressed={categoryModule===type} disabled={saving} onClick={()=>{if(type===categoryModule)return;setCategoryModule(type);setPage(1);setItems([]);setLoading(true);setNotice("");}}>{typeLabels[type]}</button>)}</div><p>Managing <strong>{typeLabels[categoryModule]}</strong> categories.</p></section>}
        <AcademicRecordTable sectionFilters={sectionFilters} resetFilters={resetFilters} config={config} error={error} instituteId={instituteId} items={items} loading={loading} openForm={openForm} openMapping={openMapping} page={page} pages={pages} refresh={refresh} restricted={restricted} saving={saving} search={search} setConfirmation={setConfirmation} setModalError={setModalError} setPage={setPage} setSearch={setSearch} setStatus={setStatus} status={status} tab={tab} total={total} />
      {confirmation && <AcademicArchiveDialog confirmation={confirmation} changeRecordStatus={changeRecordStatus} modalError={modalError} saving={saving} setConfirmation={setConfirmation} tab={tab} />}
      {(form || mapping) && (
        <AcademicEditorDialog categoryLevel={categoryLevel} categoryModule={categoryModule} change={change} closeForm={closeForm} config={config} form={form} mapping={mapping} modalError={modalError} options={options} save={save} saveMapping={saveMapping} saving={saving} setForm={setForm} setMapping={setMapping} tab={tab} />
      )}
    </InstituteShell>
  );
}
