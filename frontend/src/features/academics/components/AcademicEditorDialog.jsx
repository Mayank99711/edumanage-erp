import { FormDialog } from "../../../components/shared/Workspace";
import { LockKeyhole } from "lucide-react";
import { sectionClassLabel, sectionContext } from "../model/section-display.js";
import { guidance, labels, references, singular, typeLabels, types } from "../model/academic-config.js";

export function AcademicEditorDialog({ categoryLevel, categoryModule, change, closeForm, config, form, mapping, modalError, options, save, saveMapping, saving, setForm, setMapping, tab }) {
  return (
    <FormDialog title={mapping ? `Assign subjects · ${mapping.record.name}` : `${form.id?"Edit":"Create"} ${tab==="categories"&&categoryLevel==="sub"?"Subcategory":singular[tab]}`} description={mapping?"Choose subjects to include in this academic record.":guidance[tab]} busy={saving} onClose={closeForm} className="edu-ws-dialog">
          <form onSubmit={mapping ? saveMapping : save} className="erp-form">
            <div className="edu-ws-form-body">
              {modalError && <p role="alert"
                className="edu-ws-form-error">
                {modalError}
              </p>}

              {!mapping && tab === "sections" && form.sectionRecord && <p className="edu-ws-form-note">
                Assigned class: <strong>{sectionContext(form.sectionRecord).className}</strong><br/>
                Academic session: <strong>{sectionContext(form.sectionRecord).sessionName}</strong><br/>
                The parent class cannot be changed after creation.
              </p>}
              {mapping ? (mapping.subjects.length?mapping.subjects.map(subject => (
                <label key={subject.id} className="edu-ws-check">
                  <input type="checkbox"
                    checked={mapping.ids.includes(subject.id)}
                    onChange={() => setMapping(m => ({
                      ...m,
                      ids: m.ids.includes(subject.id)
                        ? m.ids.filter(id => id !== subject.id)
                        : [...m.ids, subject.id]
                    }))} />
                  {subject.name}
                </label>
              )):<p className="edu-ws-form-note">No active subjects found. Create a subject before assigning it.</p>) : (tab==="categories"?["name","parentId","description"]:["name", ...config.fields])
                .filter(field => !(form.id &&
                  config.immutable?.includes(field)) && (field !== "parentId" || categoryLevel === "sub"))
                .map(field => (
                  <label key={field} className={"edu-ws-field "+(["name","description","type","categoryId","parentId"].includes(field)?"edu-ws-wide":"")}>
                    <span>{field==="name"?`${tab==="categories"&&categoryLevel==="sub"?"Subcategory":singular[tab]} name`:labels[field]} {["description","capacity","durationDays","categoryId"].includes(field)?<small>Optional</small>:<b>*</b>}</span>

                    {field === "type" || references[field] ? (
                      <select
                        required={field !== "categoryId" && (field !== "parentId" || categoryLevel === "sub")}
                        value={form.values[field]}
                        onChange={e => change(field, e.target.value)}
                        >
                        <option value="">
                          {`Select ${labels[field].toLowerCase()}`}
                        </option>
                        {field === "type"
                          ? types.map(type => <option key={type}
                              value={type}>{typeLabels[type]}</option>)
                          : (options[field] || [])
                              .filter(record => field !== "parentId" ||
                                (record.type === form.values.type && !record.parentId))
                              .map(record => <option key={record.id}
                                value={record.id}>
                                {tab === "sections" && field === "classId" ? sectionClassLabel(record) : `${record.name} (${record.code})`}
                              </option>)}
                      </select>
                    ) : field === "description" ? (
                      <textarea placeholder="Describe the purpose or relevant details." maxLength={1000}
                        value={form.values[field]}
                        onChange={e => change(field, e.target.value)}
                         />
                    ) : (
                      <input
                        required={!["capacity", "durationDays"].includes(field)}
                        placeholder={({name: ({batches:"e.g. JEE Morning Batch",courses:"e.g. JEE Foundation",categories:({COURSE:"e.g. Computer Courses",EXAM:"e.g. Internal Assessment",TRAINING:"e.g. Technical Training",ACTIVITY:"e.g. Sports",EXPENSE:"e.g. Office Expenses",DOCUMENT:"e.g. Identity Documents",ENQUIRY_SOURCE:"e.g. Website Enquiry",LIBRARY_BOOK:"e.g. Science Books"})[categoryModule],subjects:"e.g. Mathematics",classes:"e.g. Grade 10",sections:"e.g. Section A","academic-sessions":"e.g. 2026–2027"})[tab] || "Enter name", capacity:"e.g. 30", durationDays:"e.g. 90"})[field]}
                        type={field.endsWith("Date") ? "date" :
                          ["capacity", "durationDays"].includes(field)
                            ? "number" : "text"}
                        min={field==="endDate"?form.values.startDate||undefined:["capacity", "durationDays"].includes(field)?1:undefined}
                        max={field==="capacity"?100000:field==="durationDays"?36500:undefined}
                        step={["capacity","durationDays"].includes(field)?1:undefined}
                        minLength={field==="name"?(tab==="sections"?1:2):undefined}
                        maxLength={field==="name"?120:undefined}
                        value={form.values[field]}
                        onChange={e => change(field, e.target.value)}
                         />
                    )}
                    {field === "categoryId" && <small >Select a course category or subcategory from Category Management. You can also leave it unclassified.</small>}
                    {field === "startDate" && <small>First day of the {tab==="batches"?"batch":"academic period"}.</small>}
                    {field === "endDate" && <small>Must be after the start date.</small>}
                    {field === "capacity" && <small>Maximum number of students.</small>}
                    {field === "durationDays" && <small>Expected course length in calendar days.</small>}
                    {field === "type" && <small >Choose the ERP module where this category will be used.</small>}
                    {references[field] && !(options[field] || []).some(record => field !== "parentId" || (record.type === form.values.type && !record.parentId)) && <small >No eligible {labels[field].toLowerCase()} available. Create one first using the relevant Academic setup page.</small>}
                  </label>
                ))}
                {form && tab === "categories" && <p className="edu-ws-form-note">Applicable module: <strong>{typeLabels[form.values.type]}</strong></p>}
                {form && <p className="edu-ws-form-note"><span className="edu-ws-auto"><LockKeyhole size={15}/> {form.id?`Record code: ${form.values.code}`:"A unique record code will be generated when you save. No manual code is required."}</span></p>}
            </div>

            <footer className="edu-ws-form-footer"><small>{mapping?"Select applicable subjects":"* Required fields"}</small>
              <button type="button" disabled={saving}
                onClick={() => {
                  setForm(null);
                  setMapping(null);
                }}
                className="edu-ws-secondary">Cancel</button>

              <button disabled={saving}
                className="edu-ws-primary">
                {saving ? "Saving..." : mapping?"Save subjects":form.id?"Save changes":`Create ${tab==="categories"&&categoryLevel==="sub"?"Subcategory":singular[tab]}`}
              </button>
            </footer>
          </form>
        </FormDialog>
  );
}
