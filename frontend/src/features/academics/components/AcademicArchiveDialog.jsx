import { FormDialog } from "../../../components/shared/Workspace";
import { singular } from "../model/academic-config.js";
import { sectionContext } from "../model/section-display.js";

export function AcademicArchiveDialog({ confirmation, deactivate, modalError, saving, setConfirmation, tab }) {
  return (
    <FormDialog title={`${tab==="academic-sessions"?"Close":"Deactivate"} ${singular[tab]}`} description="Review this change before continuing." busy={saving} onClose={()=>setConfirmation(null)} className="edu-ws-dialog"><form className="erp-form" onSubmit={e=>{e.preventDefault();if(!saving)deactivate(confirmation);}}><div className="edu-ws-form-body">{modalError&&<p role="alert" className="edu-ws-form-error">{modalError}</p>}<p className="edu-ws-form-note">{tab==="academic-sessions"?"Close":"Deactivate"} <strong>{confirmation.name}</strong>{tab === "sections" && <> in <strong>{sectionContext(confirmation).className}</strong> ({sectionContext(confirmation).sessionName})</>}? The server will reject this action if active dependent records prevent it.</p></div><footer className="edu-ws-form-footer"><button type="button" className="edu-ws-secondary" disabled={saving} onClick={()=>setConfirmation(null)}>Cancel</button><button className="edu-ws-danger" disabled={saving}>{saving?"Updating…":tab==="academic-sessions"?"Close session":"Deactivate record"}</button></footer></form></FormDialog>
  );
}
