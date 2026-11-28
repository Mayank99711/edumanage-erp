import { FileText, Video, Link2 } from "lucide-react";

export const errorText=e=>e.response?.data?.error?.message||e.message||'Request failed. Please try again.';

export const kinds={TEXT:{label:'Reading / notes',icon:FileText},LINK:{label:'External resource',icon:Link2},PDF:{label:'PDF / e-book',icon:FileText},VIDEO:{label:'Recorded video (MP4)',icon:Video}};
