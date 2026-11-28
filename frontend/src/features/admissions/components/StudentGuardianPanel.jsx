import { ActivationInvitation } from "../../activation/components/ActivationInvitation";
import { GuardianAccessManager } from "./GuardianAccessManager";
import { Loader2 } from "lucide-react";
import { api } from "../../../api/client";
import { buttonClass, inputClass, readable, secondaryClass } from "../model/admission-display.js";
import { Field } from "./AdmissionFields";

export function StudentGuardianPanel({ base, detail, endpoint, guardianError, guardianForm, guardianNotice, guardianRevision, instituteId, perform, saveGuardian, saving, setDetail, setGuardianError, setGuardianForm, setGuardianNotice, setRevision }) {
  return (
    <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Linked guardians</h3>
                    <button className={secondaryClass}
                      disabled={saving || detail.status !== "ACTIVE"}
                      onClick={() => {setGuardianError("");setGuardianNotice("");setGuardianForm({
                        fullName: "", email: "", phone: "",
                        occupation: "", relationship: "FATHER",
                        primaryContact: false
                      });}}>
                      Add guardian
                    </button>
                  </div>

                  {guardianNotice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{guardianNotice}</p>}
                  {guardianForm && (
                    <form className="space-y-3 rounded-xl border p-4"
                      noValidate onSubmit={saveGuardian}>
                      <h4 className="font-semibold">Register new guardian</h4>
                      <p className="text-sm text-slate-500">Use a unique email address. If the account already exists, use Existing guardian access.</p>
                      {["fullName", "email", "phone", "occupation"].map(key => (
                        <Field key={key} label={readable(key)}>
                          <input className={inputClass}
                            required={key !== "occupation"}
                            disabled={saving}
                            maxLength={{fullName:120,email:254,phone:25,occupation:120}[key]}
                            type={key === "email" ? "email" : "text"}
                            value={guardianForm[key]}
                            onChange={e => setGuardianForm(v => ({
                              ...v, [key]: e.target.value
                            }))} />
                        </Field>
                      ))}
                      <Field label="Relationship">
                        <select className={inputClass}
                          disabled={saving} value={guardianForm.relationship}
                          onChange={e => setGuardianForm(v => ({
                            ...v, relationship: e.target.value
                          }))}>
                          {["FATHER", "MOTHER", "LEGAL_GUARDIAN", "OTHER"].map(value => (
                            <option key={value} value={value}>
                              {readable(value)}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <label className="flex gap-2 text-sm">
                        <input type="checkbox"
                          disabled={saving} checked={guardianForm.primaryContact}
                          onChange={e => setGuardianForm(v => ({
                            ...v, primaryContact: e.target.checked
                          }))} />
                        Primary contact
                      </label>
                      {guardianError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{guardianError}</p>}
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className={buttonClass} disabled={saving}>
                          {saving && <Loader2 size={16} className="animate-spin"/>}
                          {saving ? "Saving guardian..." : "Save guardian"}
                        </button>
                        <button type="button" className={secondaryClass} disabled={saving} onClick={()=>{setGuardianForm(null);setGuardianError("");}}>Cancel</button>
                      </div>
                    </form>
                  )}

                  {(detail.guardians || []).map(link => (
                    <div key={link.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                      <div>
                        <div className="font-medium">
                          {link.guardian.fullName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {readable(link.relationship)} · {readable(link.guardian.user.status)}
                        </div>
                        <div className="break-all text-xs text-slate-500">{link.guardian.user.email}</div>
                      </div>
                      <div className="flex gap-2">
                        <button className={secondaryClass}
                          disabled={saving ||
                            link.guardian.user.status !== "ACTIVE"}
                          onClick={() => perform("post",
                            `${endpoint}/${detail.id}/guardians/${link.guardianId}/activate-membership`)}>
                          Authorize
                        </button>
                        <button disabled={saving}
                          className="text-sm font-medium text-red-600"
                          onClick={() => {
                            if (window.confirm("Remove guardian access?")) {
                              perform("delete",
                                `${endpoint}/${detail.id}/guardians/${link.guardianId}`);
                            }
                          }}>
                          Unlink
                        </button>
                      </div>
                    </div>
                  ))}

                  {detail.status === "ACTIVE" && (
  <ActivationInvitation
    key={detail.student?.user?.id}
    instituteId={instituteId}
    user={detail.student?.user}
  />
)}

<GuardianAccessManager
  key={detail.id+":"+guardianRevision}
  instituteId={instituteId}
  enrollment={detail}
  onChanged={async () => {
    const response = await api.get(
      `${base}/students/${detail.id}`
    );
    setDetail(response.data.data);
    setRevision(value => value + 1);
  }}
/>

                </div>
  );
}
