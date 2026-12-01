import { FormDialog } from "../../../components/shared/Workspace";
import { singular } from "../model/academic-config.js";
import { sectionContext } from "../model/section-display.js";

export function AcademicArchiveDialog({ confirmation, changeRecordStatus, modalError, saving, setConfirmation, tab }) {
  const closing = tab === "academic-sessions";
  const activating = !closing && !confirmation.active;
  const action = closing ? "Close" : activating ? "Activate" : "Deactivate";
  return (
    <FormDialog title={`${action} ${singular[tab]}`} description="Review this change before continuing." busy={saving} onClose={()=>setConfirmation(null)} className="edu-ws-dialog">
      <form className="erp-form" onSubmit={e=>{e.preventDefault();if(!saving)changeRecordStatus(confirmation);}}>
        <div className="edu-ws-form-body">
          {modalError && <p role="alert" className="edu-ws-form-error">{modalError}</p>}
          <p className="edu-ws-form-note">{action} <strong>{confirmation.name}</strong>{tab === "sections" && <> in <strong>{sectionContext(confirmation).className}</strong> ({sectionContext(confirmation).sessionName})</>}? {activating ? "The existing record and its history will be retained. Required parent records and academic session must be available." : "The server will reject this action if active dependent records prevent it."}</p>
        </div>
        <footer className="edu-ws-form-footer">
          <button type="button" className="edu-ws-secondary" disabled={saving} onClick={()=>setConfirmation(null)}>Cancel</button>
          <button className={activating ? "edu-ws-primary" : "edu-ws-danger"} disabled={saving}>{saving ? "Updating…" : closing ? "Close session" : `${action} record`}</button>
        </footer>
      </form>
    </FormDialog>
  );
}
