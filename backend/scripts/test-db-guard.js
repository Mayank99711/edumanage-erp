// Guard isolated release verification against accidental use of existing ERP databases.
export function isolatedDatabase(env=process.env){
 if(env.NODE_ENV!=='test'||env.ERP_ALLOW_TEST_DATABASE!=='YES')throw new Error('Explicit test mode and test database consent required');
 let url;try{url=new URL(env.DATABASE_URL);}catch{throw new Error('Explicit test database URL required');}
 if(!['postgresql:','postgres:'].includes(url.protocol)||!['localhost','127.0.0.1'].includes(url.hostname)||!/^\/(education_erp_release_test_[a-z0-9_]+|education_erp_rzp_verify_[a-z0-9_]+)$/.test(url.pathname)||url.hash||[...url.searchParams].some(([k,v])=>k!=='schema'||v!=='public'))throw new Error('Only a dedicated local test database is permitted');
 return url.pathname.slice(1);
}
