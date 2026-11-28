import { FormDialog } from "../../../components/shared/Workspace";
import { readable } from "../model/admission-display.js";

export function GuardianDetailsDialog({ parentDetail, setParentDetail }) {
  return (
    <FormDialog title={parentDetail.fullName} description="Parent / guardian profile" onClose={()=>setParentDetail(null)} className="edu-ws-dialog"><div className="edu-ws-form-body"><div className="edu-ws-wide edu-admission-review"><p><strong>Email:</strong> {parentDetail.user?.email}</p><p><strong>Phone:</strong> {parentDetail.phone}</p><p><strong>Occupation:</strong> {parentDetail.occupation||"Not provided"}</p><p><strong>Account:</strong> {readable(parentDetail.user?.status)}</p></div><div className="edu-ws-wide"><h3>Linked students</h3>{parentDetail.students?.length?parentDetail.students.map(link=><p key={link.id}>{link.enrollment.student.fullName} · {readable(link.relationship)} · {link.active?"Linked":"Inactive link"}</p>):<p>No linked students in this institution.</p>}</div></div><footer className="edu-ws-form-footer"><button className="edu-ws-secondary" onClick={()=>setParentDetail(null)}>Close</button></footer></FormDialog>
  );
}
