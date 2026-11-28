

export function Field({label,required,help,wide,children}){return <label className={'learn-field '+(wide?'learn-wide':'')}><span>{label} {required?<b aria-label="required">*</b>:<small>Optional</small>}</span>{children}{help&&<small>{help}</small>}</label>}

export function Feedback({error,notice}){return <>{error&&<div role="alert" className="learn-error">{error}</div>}{notice&&<div role="status" className="learn-notice">{notice}</div>}</>}

export function Actions({busy,disabled,onClose,label}){return <footer className="erp-dialog-footer"><button type="button" className="learn-button secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="learn-button" disabled={busy||disabled}>{busy?'Saving…':label}</button></footer>}

export function Pager({page,pages,setPage,busy}){return <div className="learn-pager"><button className="learn-button secondary" disabled={busy||page<=1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {pages||1}</span><button className="learn-button secondary" disabled={busy||page>=(pages||1)} onClick={()=>setPage(page+1)}>Next</button></div>}
