// Local-only prototype HTTP entrypoint. Do not deploy.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {ApiError,readConfig,enforceRequest,parseBody,makeApi,buildMockAdapter} from './secure-core.mjs';
const config=readConfig(process.env);
const api=makeApi({config,random:()=>randomBytes(24).toString('base64url'),adapter:buildMockAdapter({fixtures:config.fixtures})});
const staticFiles=new Map([['/','secure-preview.html'],['/secure-preview.mjs','secure-preview.mjs']]);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const send=(res,status,data,extra={})=>{if(res.writableEnded||res.destroyed)return;res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(data));};
const sessionCookie=(req)=>{const match=(req.headers.cookie||'').match(/(?:^|;\s*)mrc_session=([A-Za-z0-9_-]{16,128})(?:;|$)/);return match?.[1];};
async function body(req){
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>config.bodyLimit)throw new ApiError(413,'PAYLOAD_TOO_LARGE');chunks.push(chunk);}
 return parseBody(Buffer.concat(chunks).toString('utf8'),config.bodyLimit,x=>Buffer.byteLength(x,'utf8'));
}
const server=createServer({requestTimeout:8000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
 try{
  // Reject unexpected Host even for static requests, including DNS rebinding.
  if(req.headers.host!==new URL(config.origin).host)throw new ApiError(403,'HOST_REJECTED');
  if(req.method==='GET'&&staticFiles.has(req.url)){
   const name=staticFiles.get(req.url),c=await readFile(new URL(name,import.meta.url));
   res.writeHead(200,{...headers,'Content-Type':name.endsWith('.mjs')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});res.end(c);return;
  }
  if(!req.url?.startsWith('/api/'))throw new ApiError(404,'NOT_FOUND');
  enforceRequest({method:req.method,origin:req.headers.origin,host:req.headers.host,contentType:req.headers['content-type'],config});
  if(Number(req.headers['content-length'])>config.bodyLimit)throw new ApiError(413,'PAYLOAD_TOO_LARGE');
  const data=await api({path:req.url,body:await body(req),sessionId:sessionCookie(req),ip:req.socket.remoteAddress});
  const cookie=data.sessionId?{'Set-Cookie':'mrc_session='+data.sessionId+'; HttpOnly; SameSite=Strict; Path=/api; Max-Age=900'}:{};
  send(res,200,data.data,cookie);
 }catch(e){
  // Fixed error codes only. Never log raw request/response, input, headers, errors or credentials.
  const trusted=e instanceof ApiError;
  send(res,trusted?e.status:500,{error:trusted?e.code:'INTERNAL_ERROR'}, {'Connection':'close'});
 }
});
server.maxConnections=32;
server.listen(config.port,config.host,()=>console.log('MRC mock prototype on '+config.origin+' (no live APIs)'));
