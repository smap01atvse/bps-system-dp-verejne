// Read-only discovery of the agreed SharePoint destination. No writes or secret output.
const {SP_TENANT_ID:tenant,SP_CLIENT_ID:client,SP_CLIENT_SECRET:secret}=process.env;
if(!/^[0-9a-f-]{36}$/i.test(tenant??'')||!/^[0-9a-f-]{36}$/i.test(client??'')||!secret)throw Error('Set SP_TENANT_ID, SP_CLIENT_ID and SP_CLIENT_SECRET in a server env file.');
const root='https://graph.microsoft.com/v1.0';
try{
 const auth=await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,{method:'POST',body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials',scope:'https://graph.microsoft.com/.default'}),signal:AbortSignal.timeout(15000)});
 if(!auth.ok)throw Error('AUTH_HTTP_'+auth.status);
 const {access_token:token}=await auth.json();if(!token)throw Error('AUTH_INVALID_RESPONSE');
 async function get(path){const r=await fetch(root+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('GRAPH_HTTP_'+r.status);return r.json();}
 const site=await get('/sites/efg001.sharepoint.com:/sites/Dokumenty'),drives=await get(`/sites/${encodeURIComponent(site.id)}/drives`);
 const candidates=(drives.value??[]).filter(d=>{try{return decodeURIComponent(new URL(d.webUrl).pathname).replace(/\/$/,'')==='/sites/Dokumenty/Sdilene dokumenty';}catch{return false;}});
 if(candidates.length!==1)throw Error('EXPECTED_LIBRARY_NOT_FOUND');const drive=candidates[0];
 const folder=await get(`/drives/${encodeURIComponent(drive.id)}/root:/${encodeURIComponent('Servisní listy')}`);if(!folder.folder)throw Error('DESTINATION_IS_NOT_FOLDER');
 console.log(JSON.stringify({siteId:site.id,library:drive.name,folder:'Servisní listy',webUrl:folder.webUrl,target:{driveId:drive.id,folderId:folder.id}},null,2));
}catch(e){console.error('SharePoint discovery failed: '+(e instanceof Error&&/^(AUTH|GRAPH)_HTTP_\d{3}$|^(AUTH_INVALID_RESPONSE|EXPECTED_LIBRARY_NOT_FOUND|DESTINATION_IS_NOT_FOLDER)$/.test(e.message)?e.message:'CONNECTION_OR_RESPONSE_ERROR'));process.exitCode=1;}
