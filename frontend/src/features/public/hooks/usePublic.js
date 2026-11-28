import { useCallback, useEffect, useState } from "react";
import { fetchPublicResource } from "../api/public-api";

export function usePublic(path){
 const [state,set]=useState({loading:true});
 const [revision,setRevision]=useState(0);
 const retry=useCallback(()=>setRevision(v=>v+1),[]);
 useEffect(()=>{const controller=new AbortController();set({loading:true});fetchPublicResource(path,controller.signal).then(data=>{if(!controller.signal.aborted)set(data);}).catch(e=>{if(!controller.signal.aborted)set({error:e.response?.status===404?'Institute not found.':'Unable to load information. Please retry.'});});return()=>controller.abort();},[path,revision]);
 return {...state,retry};
}
