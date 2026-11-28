import { StudentGuardianPanel } from "./StudentGuardianPanel";
import { AdmissionDocuments } from "./AdmissionDocuments";
import { RecordCorrection } from "./RecordCorrection";
import { CompletionRecords } from "../../assessments/pages/CompletionRecords";
import { AcademicSummary } from "../../assessments/components/AcademicSummary";
import { ImageManager } from "../../../components/shared/ImageManager";
import { X } from "lucide-react";
import { api } from "../../../api/client";
import { buttonClass, inputClass, readable, secondaryClass } from "../model/admission-display.js";
import { Field, Status } from "./AdmissionFields";

export function AdmissionDetailsDialog({ allocation, approve, base, detail, endpoint, guardianError, guardianForm, guardianNotice, guardianRevision, instituteId, modalError, options, perform, remarks, review, saveGuardian, saving, setAllocation, setDetail, setGuardianError, setGuardianForm, setGuardianNotice, setRemarks, setRevision, tab }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true"
            aria-labelledby="detail-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b p-5">
              <div>
                <h2 id="detail-title" className="text-xl font-bold">
                  {detail.applicantName || detail.student?.fullName}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {detail.applicationNo || detail.studentCode}
                </p>
              </div>
              <button disabled={saving} aria-label="Close"
                onClick={() => setDetail(null)}>
                <X size={22} />
              </button>
            </header>

            <div className="space-y-5 overflow-y-auto p-6">
              <Status value={detail.status} />
              {tab === "students" && <ImageManager instituteId={instituteId} kind="student" recordId={detail.id} label="Student photo" disabled={saving}/>}

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
                <div>
                  <div className="text-slate-500">Email</div>
                  <div className="break-all font-medium">
                    {detail.email || detail.student?.user?.email}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Phone</div>
                  <div className="font-medium">
                    {detail.phone || detail.student?.phone}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Academic program</div>
                  <div className="font-medium">
                    {detail.academicClass?.name ||
                      detail.course?.name || (detail.collegeSemester?`${detail.collegeSemester.degree.name} — Semester ${detail.collegeSemester.number}`:"-")}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Session</div>
                  <div className="font-medium">
                    {detail.session?.name || "-"}
                  </div>
                </div>
              </div>

              {tab === "students" && <><AcademicSummary endpoint={`${base}/students/${detail.id}/academic-summary`}/><CompletionRecords key={detail.id} endpoint={`${base}/academic-completion/${detail.id}`} admin/></>}
              {modalError && (
                <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {modalError}
                </div>
              )}

              {(detail.dateOfBirth||detail.student?.dateOfBirth)&&<div className="edu-admission-review"><p><strong>Date of birth:</strong> {String(detail.dateOfBirth||detail.student?.dateOfBirth).slice(0,10)}</p><p><strong>Address:</strong> {detail.address||detail.student?.address||"Not provided"}</p>{detail.previousSchool&&<p><strong>Previous school:</strong> {detail.previousSchool}</p>}</div>}
              {tab==="admissions"&&<AdmissionDocuments key={detail.id} base={base} record={detail}/>}
              {tab==="admissions"&&detail.guardianName&&<div className="edu-admission-review"><h3 className="font-semibold">Guardian contact supplied with application</h3><p>{detail.guardianName} · {detail.guardianRelationship}</p><p>{detail.guardianPhone}{detail.guardianEmail?` · ${detail.guardianEmail}`:""}</p><small>Verify this information before creating or linking a guardian account.</small></div>}
              {((tab==="admissions"&&["PENDING","UNDER_REVIEW","ADDITIONAL_INFORMATION_REQUIRED"].includes(detail.status))||(tab==="students"&&detail.status==="ACTIVE"))&&<RecordCorrection key={detail.id+":"+detail.updatedAt+":"+detail.student?.updatedAt} base={base} record={detail} admission={tab==="admissions"} onSaved={async()=>{const {data}=await api.get(`${endpoint}/${detail.id}`);setDetail(data.data);setRevision(v=>v+1);}}/>}
              <Field label="Administrative remarks">
                <textarea className={inputClass} rows={3}
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  placeholder="Enter review or status change remarks" />
              </Field>

              {tab === "admissions" &&
                detail.status === "UNDER_REVIEW" && !detail.collegeSemesterId && (
                  <Field label={detail.classId ? "Allocate section" : "Allocate batch"}>
                    <select className={inputClass}
                      value={allocation}
                      onChange={e => setAllocation(e.target.value)}>
                      <option value="">Select allocation</option>
                      {options.map(option => (
                        <option key={option.id} value={option.id}>
                          {option.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

              {tab === "students" && (
                <StudentGuardianPanel base={base} detail={detail} endpoint={endpoint} guardianError={guardianError} guardianForm={guardianForm} guardianNotice={guardianNotice} guardianRevision={guardianRevision} instituteId={instituteId} perform={perform} saveGuardian={saveGuardian} saving={saving} setDetail={setDetail} setGuardianError={setGuardianError} setGuardianForm={setGuardianForm} setGuardianNotice={setGuardianNotice} setRevision={setRevision} />
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t bg-slate-50 p-4">
              <button className={secondaryClass} disabled={saving}
                onClick={() => setDetail(null)}>Close</button>

              {tab === "admissions" && (
                <>
                  {["PENDING", "ADDITIONAL_INFORMATION_REQUIRED"].includes(detail.status) && (
                    <button className={buttonClass}
                      disabled={saving || remarks.trim().length < 3}
                      onClick={() => review("UNDER_REVIEW")}>
                      Start review
                    </button>
                  )}

                  {detail.status === "UNDER_REVIEW" && (
                    <>
                      <button className={secondaryClass}
                        disabled={saving || remarks.trim().length < 3}
                        onClick={() => review("ADDITIONAL_INFORMATION_REQUIRED")}>
                        Request information
                      </button>
                      <button className={secondaryClass + " !text-red-600"}
                        disabled={saving || remarks.trim().length < 3}
                        onClick={() => review("REJECTED")}>
                        Reject
                      </button>
                      <button className={buttonClass}
                        disabled={saving || (!detail.collegeSemesterId && !allocation) ||
                          remarks.trim().length < 3}
                        onClick={approve}>
                        Approve & enroll
                      </button>
                    </>
                  )}
                </>
              )}

              {tab === "students" && (
                <>
                  {(detail.status === "ACTIVE"
                    ? ["SUSPENDED", "COMPLETED", "WITHDRAWN"]
                    : detail.status === "SUSPENDED"
                      ? ["ACTIVE", "WITHDRAWN"] : []
                  ).map(value => (
                    <button key={value} className={secondaryClass}
                      disabled={saving || remarks.trim().length < 3}
                      onClick={() => {
                        if (window.confirm(`Change status to ${readable(value)}?`)) {
                          perform("patch",
                            `${endpoint}/${detail.id}/status`,
                            { status: value, remarks });
                        }
                      }}>
                      {readable(value)}
                    </button>
                  ))}

                  {detail.status === "ACTIVE" && (
                    <>
<button className={buttonClass}
                      disabled={saving ||
                        detail.student?.user?.status !== "ACTIVE"}
                      onClick={() => perform("post",
                        `${endpoint}/${detail.id}/activate-membership`)}>
                      Authorize portal access
                    </button>
<button
  className={secondaryClass}
  disabled={
    saving ||
    remarks.trim().length < 3 ||
    detail.student?.user?.status !== "ACTIVE"
  }
  onClick={() => {
    if (window.confirm("Reauthorize suspended student access?")) {
      perform(
        "post",
        `${base}/students/memberships/${detail.student.user.id}/reauthorize`,
        { remarks }
      );
    }
  }}>
  Reauthorize student access
</button>
</>

                  )}
                </>
              )}
            </footer>
          </section>
        </div>
  );
}
