import { AdminRecordTable } from "./AdminRecordTable";
import { EmployeeAccessDialog } from "./EmployeeAccessDialog";
import { AdminEditorDialog } from "./AdminEditorDialog";
import { ImageManager } from "../../../components/shared/ImageManager";
import { InstituteShell, SetupOverview } from "../../../layouts/InstituteShell";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api } from "../../../api/client";
import { errorMessage, fields, navigation } from "../model/admin-config.js";

export function AdminWorkspace({ instituteId, membership }) {
  const [params,setParams] = useSearchParams();
  const tab = navigation.some(n=>n[0]===params.get("view")) ? params.get("view") : "overview";
  const setTab = key=>setParams({view:key});
  const [items, setItems] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [permissionSearch, setPermissionSearch] = useState("");
  const [roles, setRoles] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(null);
  const [accessDialog, setAccessDialog] = useState(null);
  const [accessBusy, setAccessBusy] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const base = `/institutes/${instituteId}`;
  const endpoint = name => name === "branches"
    ? `${base}/branches`
    : `${base}/admin/${name}`;

  async function load() {
    setLoading(true);
    setError("");
    try {
      if (tab === "overview") {
        const { data } = await api.get(endpoint(tab));
        setMetrics(data.data);
      } else {
        const { data } = await api.get(endpoint(tab), {
          params: tab === "branches"
            ? { page, limit: 20, search } : undefined
        });
        setItems(data.items || []);
        setTotalPages(data.meta?.totalPages || 1);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setItems([]);

    async function fetchData() {
      try {
        const { data } = await api.get(endpoint(tab), {
          params: tab === "branches"
            ? { page, limit: 20, search } : undefined
        });
        if (cancelled) return;
        if (tab === "overview") setMetrics(data.data);
        else {
          setItems(data.items || []);
          setTotalPages(data.meta?.totalPages || 1);
        }
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [tab, page, search, instituteId]);

  async function openForm(item = null) {
    setFormError("");
    setPermissionSearch("");
    setError("");

    try {
      if (tab === "roles") {
        const { data } = await api.get(endpoint("permissions"));
        setPermissions(data.items);
      }

      if (tab === "employees") {
        const [r, b] = await Promise.all([
          api.get(endpoint("roles")),
          api.get(endpoint("branches"), {
            params: { limit: 100, status: "active" }
          })
        ]);
        setRoles(r.data.items.filter(x => x.active));
        setBranches(b.data.items);
      }

      setForm({
        id: item?.id,
        values: item ? {
          ...Object.fromEntries(
            fields[tab].map(([key]) => [key, item[key] || ""])
          ),
          fullName: item.membership?.user?.fullName,
          email: tab === "employees"
            ? item.membership?.user?.email : item.email,
          joiningDate: item.joiningDate?.slice(0, 10),
          branchId: item.branchId || "",
          permissionIds: item.permissions?.map(p => p.permissionId) || [],
          roleIds: item.membership?.assignedRoles?.map(r => r.roleId) || [],
          active: item.active
        } : {
          permissionIds: [],
          roleIds: [],
          branchId: "",
          active: true
        }
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function change(key, value) {
    setForm(old => ({
      ...old,
      values: { ...old.values, [key]: value }
    }));
  }

  function toggle(key, value) {
    const current = form.values[key] || [];
    change(key, current.includes(value)
      ? current.filter(x => x !== value)
      : [...current, value]);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      const values = form.values;
      let body;

      if (tab === "branches") {
        body = Object.fromEntries(fields.branches.map(([key]) =>
          [key, values[key] || (["name", "code"].includes(key) ? "" : null)]
        ));
        body.active = values.active;
      }

      if (tab === "roles") {
        body = {
          name: values.name,
          code: values.code,
          description: values.description || "",
          permissionIds: values.permissionIds,
          active: values.active
        };
      }

      if (tab === "employees") {
        body = {
          department: values.department,
          designation: values.designation,
          phone: values.phone || "",
          branchId: values.branchId || null,
          joiningDate: new Date(values.joiningDate).toISOString(),
          roleIds: values.roleIds
        };

        if (!form.id) {
          Object.assign(body, {
            fullName: values.fullName,
            email: values.email,
            employeeCode: values.employeeCode
          });
        }
      }

      if (form.id) {
        await api.patch(`${endpoint(tab)}/${form.id}`, body);
      } else {
        await api.post(endpoint(tab), body);
      }

      setForm(null);
      await load();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(item) {
    if (!window.confirm("Deactivate this record?")) return;
    try {
      await api.delete(`${endpoint(tab)}/${item.id}`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const displayed = tab === "branches" ? items : items.filter(item =>
    JSON.stringify(item).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <InstituteShell instituteId={instituteId} membership={membership} active={tab} busy={saving} onNavigate={key=>{if(!navigation.some(n=>n[0]===key))return false;setTab(key);setSearch("");setPage(1);return true;}}>
          <div className="edu-ws-page-head">
            <div><h2>{tab === "overview" ? "Institution overview" : tab === "employees" ? "Teachers & staff" : navigation.find(n=>n[0]===tab)?.[1]}</h2><p>{{overview:"Set up and manage your institution from one workspace.",branches:"Manage institutional locations and contact details.",employees:"Manage employee records, assignments and account access.",roles:"Define and assign granular access to institutional workflows."}[tab]}</p></div>
            {tab === "overview" && <ImageManager instituteId={instituteId} kind="institute" recordId={instituteId} label="Institution logo" disabled={saving}/>}
            {tab !== "overview" && <button onClick={()=>openForm()} className="edu-ws-primary"><Plus size={17}/> Add {tab === "branches" ? "branch" : tab === "roles" ? "role" : "employee"}</button>}
          </div>

          {error && <div role="alert"
            className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">
            {error} <button onClick={load} className="underline">Retry</button>
          </div>}

          {loading ? <p>Loading...</p> : tab === "overview" ? (
            metrics && <SetupOverview instituteId={instituteId} metrics={metrics} onNavigate={key=>{setTab(key);setSearch("");setPage(1);}}/>
          ) : (
            <AdminRecordTable deactivate={deactivate} displayed={displayed} instituteId={instituteId} openForm={openForm} page={page} saving={saving} search={search} setAccessDialog={setAccessDialog} setPage={setPage} setSearch={setSearch} tab={tab} totalPages={totalPages} />
          )}
      {accessDialog && (
        <EmployeeAccessDialog accessBusy={accessBusy} accessDialog={accessDialog} instituteId={instituteId} load={load} setAccessBusy={setAccessBusy} setAccessDialog={setAccessDialog} />
      )}
      {form && (
        <AdminEditorDialog branches={branches} change={change} form={form} formError={formError} permissionSearch={permissionSearch} permissions={permissions} roles={roles} save={save} saving={saving} setForm={setForm} setPage={setPage} setPermissionSearch={setPermissionSearch} setSearch={setSearch} setTab={setTab} tab={tab} toggle={toggle} />
      )}
    </InstituteShell>
  );
}
