import { AdmissionDirectory } from "./AdmissionDirectory";
import { GuardianDetailsDialog } from "./GuardianDetailsDialog";
import { AdmissionDetailsDialog } from "./AdmissionDetailsDialog";
import { ManualAdmission } from "./ManualAdmission";
import { InstituteShell } from "../../../layouts/InstituteShell";
import { validateGuardian, guardianSaveError } from "../model/guardian-create.js";
import { useEffect, useState } from "react";
import { GraduationCap, Users, ClipboardList } from "lucide-react";
import { api } from "../../../api/client";
import { errorMessage } from "../model/admission-display.js";

export function AdmissionWorkspace({ instituteId, membership }) {
  const base = `/institutes/${instituteId}`;

  const [tab, setTab] = useState("admissions");
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [metrics, setMetrics] = useState(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [allocation, setAllocation] = useState("");
  const [options, setOptions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [guardianForm, setGuardianForm] = useState(null);
  const [guardianError, setGuardianError] = useState("");
  const [guardianNotice, setGuardianNotice] = useState("");
  const [guardianRevision, setGuardianRevision] = useState(0);
  const [manual,setManual]=useState(false);
  const [notice,setNotice]=useState("");
  const [parentDetail,setParentDetail]=useState(null);

  const endpoint = tab === "admissions"
    ? `${base}/admissions/applications`
    : tab === "students"
      ? `${base}/students`
      : `${base}/students/directory/guardians`;

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(endpoint, {
          params: {
            page,
            limit: 15,
            ...(search ? { search } : {}),
            ...(status && tab !== "parents" ? { status } : {})
          }
        });

        if (!cancelled) {
          setItems(data.items || []);
          setMeta(data.meta || {});
        }
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          setError(errorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [endpoint, page, search, status, revision, tab]);

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      ["", "PENDING", "UNDER_REVIEW", "APPROVED"].map(status =>
        api.get(`${base}/admissions/applications`, {
          params: {
            limit: 1,
            ...(status ? { status } : {})
          }
        })
      )
    ).then(results => {
      if (!cancelled) {
        setMetrics(results.map(r => r.data.meta.total));
      }
    }).catch(() => {
      if (!cancelled) setMetrics(null);
    });

    return () => { cancelled = true; };
  }, [base, revision]);

  function changeTab(value) {
    if (value === tab) return;
    setTab(value);
    setSearch("");
    setStatus("");
    setPage(1);
    setItems([]);
    setDetail(null);
    setNotice("");
  }

  async function openDetail(item) {
    setSaving(true);
    setModalError("");
    setRemarks("");
    setAllocation("");
    setOptions([]);
    setGuardianForm(null);
    setGuardianError("");
    setGuardianNotice("");

    try {
      const { data } = await api.get(`${endpoint}/${item.id}`);
      setDetail(data.data);

      if (tab === "admissions" &&
          data.data.status === "UNDER_REVIEW") {

        const application = data.data;
        if(application.collegeSemesterId)return;
        const resource = application.classId
          ? "sections" : "batches";

        const records = [];
        let currentPage = 1;
        let totalPages = 1;

        do {
          const response = await api.get(
            `${base}/academics/${resource}`,
            { params: {
                page: currentPage,
                limit: 100,
                status: "active"
            }}
          );

          records.push(...response.data.items);
          totalPages = response.data.meta.totalPages;
          currentPage++;
        } while (currentPage <= totalPages);

        setOptions(records.filter(record =>
          application.classId
            ? record.classId === application.classId
            : record.courseId === application.courseId &&
              record.sessionId === application.sessionId
        ));
      }
    } catch (err) {
      setModalError(errorMessage(err));
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function perform(method, path, body) {
    setSaving(true);
    setModalError("");

    try {
      await api.request({ method, url: path, data: body });
      setDetail(null);
      setGuardianForm(null);
      setRevision(value => value + 1);
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveGuardian(event) {
    event.preventDefault();
    if (saving || !guardianForm || !detail) return;
    setGuardianNotice("");
    const { error, payload } = validateGuardian(guardianForm);
    setGuardianError(error);
    if (error) return;
    const enrollmentId = detail.id;
    setSaving(true);
    try {
      const response = await api.post(`${base}/students/${enrollmentId}/guardians`, payload);
      const link = response.data.data;
      setDetail(current => current?.id === enrollmentId && link
        ? { ...current, guardians: [...(current.guardians || []).filter(item => item.id !== link.id).map(item => payload.primaryContact ? {...item, primaryContact: false} : item), link] }
        : current);
      setGuardianForm(null);
      setGuardianNotice("Guardian saved and linked successfully. Next: send the guardian's account activation invitation.");
      setRevision(value => value + 1);
      setGuardianRevision(value => value + 1);
      try {
        const refreshed = await api.get(`${base}/students/${enrollmentId}`);
        setDetail(current => current?.id === enrollmentId ? refreshed.data.data : current);
      } catch {
        setGuardianNotice("Guardian saved and linked. Could not refresh all details. Close and reopen the student profile before making further changes.");
      }
    } catch (err) {
      setGuardianError(guardianSaveError(err));
    } finally {
      setSaving(false);
    }
  }

  function review(nextStatus) {
    return perform(
      "patch",
      `${endpoint}/${detail.id}/review`,
      { status: nextStatus, remarks }
    );
  }

  function approve() {
    return perform(
      "post",
      `${endpoint}/${detail.id}/approve`,
      {
        remarks,
        ...(detail.collegeSemesterId?{}:detail.classId
          ? { sectionId: allocation }
          : { batchId: allocation })
      }
    );
  }

  const navigation = [
    { id: "admissions", label: "Admissions", icon: ClipboardList },
    { id: "students", label: "Students", icon: GraduationCap },
    { id: "parents", label: "Parents & Guardians", icon: Users }
  ];

  const currentLabel = navigation.find(n => n.id === tab).label;

  return (
    <InstituteShell instituteId={instituteId} membership={membership} active="admissions" busy={saving}>
      <AdmissionDirectory changeTab={changeTab} currentLabel={currentLabel} error={error} items={items} loading={loading} membership={membership} meta={meta} metrics={metrics} navigation={navigation} notice={notice} openDetail={openDetail} page={page} saving={saving} search={search} setManual={setManual} setPage={setPage} setParentDetail={setParentDetail} setRevision={setRevision} setSearch={setSearch} setStatus={setStatus} status={status} tab={tab} />

      {manual&&<ManualAdmission instituteId={instituteId} onClose={()=>setManual(false)} onCreated={record=>{setManual(false);setSearch("");setStatus("");setPage(1);setRevision(v=>v+1);setNotice(`Application created: ${record.applicationNo}. Open its details to start review.`);}}/>}
      {parentDetail&&<GuardianDetailsDialog parentDetail={parentDetail} setParentDetail={setParentDetail} />}
      {detail && (
        <AdmissionDetailsDialog allocation={allocation} approve={approve} base={base} detail={detail} endpoint={endpoint} guardianError={guardianError} guardianForm={guardianForm} guardianNotice={guardianNotice} guardianRevision={guardianRevision} instituteId={instituteId} modalError={modalError} options={options} perform={perform} remarks={remarks} review={review} saveGuardian={saveGuardian} saving={saving} setAllocation={setAllocation} setDetail={setDetail} setGuardianError={setGuardianError} setGuardianForm={setGuardianForm} setGuardianNotice={setGuardianNotice} setRemarks={setRemarks} setRevision={setRevision} tab={tab} />
      )}
    </InstituteShell>
  );
}
