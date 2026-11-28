import {createContext,useContext,useEffect,useState,useCallback} from 'react';
import {api} from '../../api/client';
const HealthContext=createContext(null);
export function HealthProvider({children}){const [state,setState]=useState('loading');const refresh=useCallback(async()=>{setState('loading');try{await api.get('/health/ready');setState('ready');}catch(e){setState(e.response?.status===503?'database unavailable':'API unavailable');}},[]);useEffect(()=>{refresh();},[refresh]);return <HealthContext.Provider value={{state,refresh}}>{children}</HealthContext.Provider>;}
export const useHealth=()=>useContext(HealthContext);
