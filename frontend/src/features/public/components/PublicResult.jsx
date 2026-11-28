

export function Result({state,children,empty='No published records yet.'}){
 if(state.loading)return <div className="release-public-state" role="status"><p>Loading information…</p></div>;
 if(state.error)return <div role="alert" className="release-public-state"><p>{state.error}</p><button type="button" onClick={state.retry}>Retry</button></div>;
 if(!state.data||Array.isArray(state.data)&&!state.data.length)return <div className="release-public-state"><p>{empty}</p></div>;
 return children(state.data);
}
