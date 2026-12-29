import { redeemOneTimeLink } from '../lib/store.js';
import { send, readJson } from '../lib/http.js';
export default async function handler(req,res) {
 if(req.method!=='POST') return send(res,405,{error:'POST ব্যবহার করো'});
 try { const body=await readJson(req); const code=String(body.code||''); if(!/^[A-Za-z0-9_-]{20,40}$/.test(code)) return send(res,400,{error:'গিফট কোড সঠিক নয়'}); const gift=await redeemOneTimeLink(code); return send(res,200,gift); } catch(e) { return send(res,e.status||500,{error:e.message||'গিফট খোলা যায়নি'}); }
}
