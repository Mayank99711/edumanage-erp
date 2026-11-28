import { AdmissionOverview } from "../components/AdmissionOverview";
import { NativeAdmissionForm } from "../components/NativeAdmissionForm";
import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { api } from "../../../api/client";
import { emptyGuardian, guardianPayload } from "../model/guardian-form";
import { validateAdmissionStep } from "../model/admission-form";

export function PublicAdmission() {
  const { slug } = useParams();

  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [step,setStep]=useState(0);
  const [confirmed,setConfirmed]=useState(false);
  const [reload,setReload]=useState(0);
  const [documents,setDocuments]=useState({});
  const [uploadProgress,setUploadProgress]=useState(null);
  const heading=useRef(null);
  const submitted=useRef(false);
  useEffect(()=>{heading.current?.focus();},[step]);

  const [form, setForm] = useState({
    ...emptyGuardian,
    applicantName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    address: "",
    previousSchool: "",
    sessionId: "",
    classId: "",
    courseId: "",
    collegeSemesterId: ""
  });

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setOptions(null);
    setSuccess(false);
    setStep(0);setConfirmed(false);setDocuments({});setUploadProgress(null);submitted.current=false;
    setForm({...emptyGuardian,applicantName:"",email:"",phone:"",dateOfBirth:"",address:"",previousSchool:"",sessionId:"",classId:"",courseId:"",collegeSemesterId:""});

    api.get(`/public/admissions/${encodeURIComponent(slug)}/options`)
      .then(({ data }) => {
        if (!cancelled) setOptions(data.data);
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.response?.data?.error?.message ||
            "Admissions are currently unavailable.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [slug,reload]);

  function update(key, value) {
    setConfirmed(false);
    setForm(previous => ({
      ...previous,
      [key]: value,
      ...(key === "sessionId"
        ? { classId: "", courseId: "",collegeSemesterId:"" } : {}),
      ...(key === "classId" ? { courseId: "",collegeSemesterId:"" } : {}),
      ...(key === "courseId" ? { classId: "",collegeSemesterId:"" } : {}),
      ...(key === "collegeSemesterId" ? { classId:"",courseId:"" } : {})
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if(saving||submitted.current)return;
    const problem=validateAdmissionStep(form,options,step);
    if(problem){setError(problem);return;}
    if(step<2){setStep(step+1);return;}
    for(const index of [0,1]){const invalid=validateAdmissionStep(form,options,index);if(invalid){setError(invalid);setStep(index);return;}}
    if(!confirmed){setError('Please confirm the accuracy of your application.');return;}
    submitted.current=true;
    setSaving(true);

    try {
      const payload={
          ...guardianPayload(form),
          applicantName: form.applicantName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          dateOfBirth: new Date(form.dateOfBirth).toISOString(),
          address: form.address.trim(),
          previousSchool: form.previousSchool.trim() || null,
          sessionId: form.sessionId,
          classId: form.classId || null,
          courseId: form.courseId || null,
          collegeSemesterId: form.collegeSemesterId || null
        };
      const path=`/public/admissions/${encodeURIComponent(slug)}/applications`;
      const files=Object.entries(documents).filter(([,file])=>file);
      if(files.length){
        const body=new FormData();body.append('application',JSON.stringify(payload));files.forEach(([name,file])=>body.append(name,file));
        await api.post(path,body,{timeout:480000,onUploadProgress:event=>setUploadProgress(event.total?Math.round(event.loaded/event.total*100):null)});
      }else await api.post(path,payload);

      setDocuments({});setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error?.message ||
        "Unable to submit your application. Please try again.");
    } finally {
      submitted.current=false;
      setSaving(false);setUploadProgress(null);
    }
  }

  const classes = (options?.classes || []).filter(
    item => item.sessionId === form.sessionId
  );

  const courses = options?.courses || [];
  const semesters=(options?.collegeSemesters||[]).filter(s=>s.sessionId===form.sessionId);

  return (
    <div className="release-admission min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <GraduationCap size={24} />
            </div>
            <div>
              <div className="font-bold">
                {options?.institute?.name || "EduManage"}
              </div>
              <div className="text-xs text-slate-500">
                Student Registration
              </div>
            </div>
          </div>

          <Link to={`/institute/${slug}`}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600">
            <ArrowLeft size={16} /> Back to website
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[340px_1fr] lg:px-8 lg:py-14">

        <AdmissionOverview />

        <NativeAdmissionForm classes={classes} confirmed={confirmed} courses={courses} documents={documents} error={error} form={form} heading={heading} loading={loading} options={options} saving={saving} semesters={semesters} setConfirmed={setConfirmed} setDocuments={setDocuments} setError={setError} setReload={setReload} setStep={setStep} slug={slug} step={step} submit={submit} success={success} update={update} uploadProgress={uploadProgress} />
      </main>
    </div>
  );
}
