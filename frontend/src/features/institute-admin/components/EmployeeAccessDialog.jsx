import { FormDialog } from "../../../components/shared/Workspace";
import { EmployeeAccessAuthorization } from "./EmployeeAccessAuthorization";
import { ActivationInvitation } from "../../activation/components/ActivationInvitation";

export function EmployeeAccessDialog({ accessBusy, accessDialog, instituteId, load, setAccessBusy, setAccessDialog }) {
  return (
    <FormDialog title={accessDialog.kind === "invite" ? "Activate employee account" : "Authorize employee access"}
          description={`${accessDialog.item.membership.user.fullName} · ${accessDialog.item.employeeCode}`}
          className="edu-ws-dialog employee-access-dialog" busy={accessBusy}
          onClose={()=>{if(!accessBusy){setAccessDialog(null);load();}}}>
          <div className="employee-access-body">
            {accessDialog.kind === "invite" ? <ActivationInvitation key={accessDialog.item.membership.user.id} instituteId={instituteId} user={accessDialog.item.membership.user} onBusyChange={setAccessBusy}/>
              : <EmployeeAccessAuthorization key={accessDialog.item.id} instituteId={instituteId} employee={accessDialog.item} onBusyChange={setAccessBusy}/>}
          </div>
          <footer className="erp-dialog-footer"><button type="button" className="edu-ws-secondary" disabled={accessBusy} onClick={()=>{setAccessDialog(null);load();}}>Close</button></footer>
        </FormDialog>
  );
}
