const isoDay=/^\d{4}-\d{2}-\d{2}$/;
export function shiftDay(day,offset){
 if(!isoDay.test(day))return '';
 const d=new Date(`${day}T00:00:00Z`);
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==day)return '';
 d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);
}
export function weekDays(from){return Array.from({length:7},(_,i)=>shiftDay(from,i)).filter(Boolean);}
export function lessonsByDay(rows,from){return weekDays(from).map(day=>({day,lessons:rows.filter(r=>r.day?.slice(0,10)===day).sort((a,b)=>a.startMinute-b.startMinute)}));}
