import { Field, inputClass } from "./PublicAdmissionField";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Loader2, AlertCircle } from "lucide-react";
import { GuardianContact } from "./GuardianContact";
import { admissionProgram } from "../model/admission-form";

export function NativeAdmissionForm({ classes, confirmed, courses, documents, error, form, heading, loading, options, saving, semesters, setConfirmed, setDocuments, setError, setReload, setStep, slug, step, submit, success, update, uploadProgress }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          {loading ? (
            <div className="flex justify-center gap-3 p-20 text-slate-500">
              <Loader2 className="animate-spin" />
              Loading admission information...
            </div>
          ) : success ? (
            <div className="p-12 text-center">
              <CheckCircle2 size={64}
                className="mx-auto text-emerald-500" />
              <h2 className="mt-6 text-2xl font-bold">
                Application received
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                Your admission request has been received for processing.
                Submission does not guarantee admission or portal access.
              </p>
              <Link to={`/institute/${slug}`}
                className="mt-8 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white">
                Return to institution
              </Link>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 p-6 lg:p-8">
                <div className="flex items-center gap-3">
                  <ClipboardList className="text-blue-600" />
                  <h2 className="text-2xl font-bold">
                    Student registration / admission application
                  </h2>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  Complete each step, then review your information before submitting.
                </p>
              </div>

              {error && (
                <div role="alert"
                  className="m-6 flex gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={20} className="shrink-0" />
                  {error}
                </div>
              )}

              {!options&&error&&<button type="button" className="m-6 rounded-lg border px-4 py-2 text-blue-700" onClick={()=>setReload(n=>n+1)}>Retry loading admissions</button>}
              {options && (
                <form onSubmit={submit}>
                  <ol className="release-admission-steps" aria-label="Application progress">{['Personal details','Academic program','Review & submit'].map((label,index)=><li key={label} aria-current={step===index?'step':undefined} data-done={index<step}><span>{index+1}</span>{label}</li>)}</ol>
                  <div className="space-y-8 p-6 lg:p-8">

                    {step===0&&<section>
                      <h3 ref={heading} tabIndex={-1} className="mb-5 text-lg font-bold">
                        01. Personal information
                      </h3>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Applicant full name *">
                          <input required minLength={2} maxLength={120}
                            className={inputClass}
                            value={form.applicantName}
                            onChange={e => update("applicantName", e.target.value)} />
                        </Field>

                        <Field label="Date of birth *">
                          <input required type="date"
                            max={new Date().toISOString().slice(0, 10)}
                            className={inputClass}
                            value={form.dateOfBirth}
                            onChange={e => update("dateOfBirth", e.target.value)} />
                        </Field>

                        <Field label="Email address *">
                          <input required type="email" maxLength={254}
                            className={inputClass}
                            value={form.email}
                            onChange={e => update("email", e.target.value)} />
                        </Field>

                        <Field label="Mobile number *">
                          <input required type="tel" autoComplete="tel"
                            minLength={7} maxLength={25}
                            className={inputClass}
                            value={form.phone}
                            onChange={e => update("phone", e.target.value)} />
                        </Field>

                        <div className="sm:col-span-2">
                          <Field label="Residential address *">
                            <textarea required minLength={5}
                              maxLength={1000} rows={3}
                              className={inputClass}
                              value={form.address}
                              onChange={e => update("address", e.target.value)} />
                          </Field>
                        </div>
                      </div>
                      <div className="mt-6"><GuardianContact form={form} onChange={update} disabled={saving}/></div>
                    </section>}

                    {step===1&&<section>
                      <h3 ref={heading} tabIndex={-1} className="mb-5 text-lg font-bold">
                        02. Academic information
                      </h3>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Academic session *">
                          <select required className={inputClass}
                            value={form.sessionId}
                            onChange={e => update("sessionId", e.target.value)}>
                            <option value="">Select session</option>
                            {(options.sessions || []).map(item => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field label="Previous institution">
                          <input maxLength={200}
                            className={inputClass}
                            value={form.previousSchool}
                            onChange={e => update("previousSchool", e.target.value)} />
                        </Field>

                        {classes.length > 0 && (
                          <Field label="Class">
                            <select className={inputClass}
                              value={form.classId}
                              onChange={e => update("classId", e.target.value)}>
                              <option value="">Select class</option>
                              {classes.map(item => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                          </Field>
                        )}

                        {options.academicMode==='COLLEGE'&&<Field label="Degree / first semester"><select className={inputClass} required value={form.collegeSemesterId} onChange={e=>update('collegeSemesterId',e.target.value)}><option value="">Select first semester</option>{semesters.map(s=><option key={s.id} value={s.id}>{s.degree.name} — Semester {s.number}</option>)}</select>{form.sessionId&&!semesters.length&&<p className="text-sm text-slate-500">No first-semester intake is configured for this session.</p>}</Field>}
                        {courses.length > 0 && (
                          <Field label="Course">
                            <select className={inputClass}
                              disabled={!form.sessionId}
                              value={form.courseId}
                              onChange={e => update("courseId", e.target.value)}>
                              <option value="">Select course</option>
                              {courses.map(item => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                          </Field>
                        )}
                      </div>

                      <p className="mt-4 text-xs text-slate-500">
                        Select one academic program for your application.
                      </p>
                    </section>}
                    {step===2&&<section><h3 ref={heading} tabIndex={-1} className="mb-4 text-lg font-bold">03. Review your application</h3><p className="text-sm text-slate-600">Verify your details. The institution will review your application before granting admission.</p><dl className="release-admission-review">{[['Applicant',form.applicantName],['Date of birth',form.dateOfBirth],['Email',form.email],['Phone',form.phone],['Address',form.address],['Guardian contact',form.guardianName?[form.guardianName,form.guardianRelationship,form.guardianPhone,form.guardianEmail].filter(Boolean).join(' · '):'Not provided'],['Previous institution',form.previousSchool||'Not provided'],['Academic session',options.sessions?.find(s=>s.id===form.sessionId)?.name],['Academic program',admissionProgram(form,options)]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Not selected'}</dd></div>)}</dl>{options.documentUploadEnabled&&<div className="mt-5 rounded-xl border p-4 space-y-3"><h4 className="font-semibold">Optional admission documents</h4><p className="text-sm text-slate-600">Upload only documents you are authorized to share. JPEG, PNG or PDF, up to 5 MB per file. A photo must be JPEG or PNG. Files are screened and stored privately for admission review.</p>{[['photo','Applicant photo','image/jpeg,image/png'],['academicRecord','Academic record','image/jpeg,image/png,application/pdf'],['identityProof','Identity proof','image/jpeg,image/png,application/pdf']].map(([key,label,accept])=><div key={key}><label className="block text-sm font-medium">{label}<input key={`${key}-${documents[key]?.name||'empty'}`} type="file" accept={accept} disabled={saving} className={inputClass} onChange={e=>{const file=e.target.files?.[0];if(file&&file.size>5*1024*1024){e.target.value='';setError('Choose a file no larger than 5 MB');return;}setError('');setConfirmed(false);setDocuments(d=>({...d,[key]:file}));}}/></label>{documents[key]&&<div className="flex gap-2 items-center text-sm"><span className="break-all">{documents[key].name}</span><button type="button" disabled={saving} className="text-red-700 underline" onClick={()=>{setConfirmed(false);setDocuments(d=>({...d,[key]:null}));}}>Remove</button></div>}</div>)}{saving&&uploadProgress!==null&&<p role="status" className="text-sm">{uploadProgress<100?`Uploading ${uploadProgress}%`:'Screening and saving documents…'}</p>}</div>}<label className="release-admission-confirm"><input required type="checkbox" checked={confirmed} disabled={saving} onChange={e=>setConfirmed(e.target.checked)}/><span>I confirm the information is accurate and understand it will be sent to the selected institution for admission review.</span></label></section>}
                  </div>

                  <footer className="flex flex-wrap items-center justify-between gap-4 border-t bg-slate-50 p-6">
                    <div className="flex items-center gap-3">{step>0&&<button type="button" disabled={saving} className="rounded-lg border bg-white px-4 py-3 text-sm font-semibold" onClick={()=>{setError('');setStep(n=>n-1)}}><ArrowLeft size={16} className="inline"/> Back</button>}<span className="text-xs text-slate-500">Step {step+1} of 3 · * Required fields</span></div>

                    <button type="submit"
                      disabled={saving || (step===2&&!confirmed)}
                      className="inline-flex items-center gap-3 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                      {saving ? "Submitting..." : step===2 ? "Submit application" : "Continue"}
                      {saving
                        ? <Loader2 size={18} className="animate-spin" />
                        : <ArrowRight size={18} />}
                    </button>
                  </footer>
                </form>
              )}
            </>
          )}
        </section>
  );
}
