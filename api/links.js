import { createOneTimeLink } from '../lib/store.js';
import { send, readJson, requireAdmin } from '../lib/http.js';
export default async function handler(req,res) {
 if(req.method!=='POST') return send(res,405,{error:'POST ব্যবহার করো'});
 if(!requireAdmin(req,res)) return;
 try { const body=await readJson(req); const hours=Number(body.expiresInHours); if(![1,24,72,168].includes(hours)) return send(res,400,{error:'মেয়াদ নির্বাচন ঠিক নেই'}); const result=await createOneTimeLink({occasion:body.occasion,expiresInHours:hours}); return send(res,200,{code:result.code,expiresAt:result.expiresAt,expiresAtLabel:new Date(result.expiresAt).toLocaleString('bn-BD')}); } catch(e) { return send(res,500,{error:e.message||'লিংক তৈরি হয়নি'}); }
}
