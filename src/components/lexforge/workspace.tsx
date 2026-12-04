import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Session } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { lovable } from '@/integrations/lovable';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { toast } from 'sonner';
import { Loader2, ShieldCheck } from 'lucide-react';
import { getOfficialCorpus, type OfficialDoc } from '@/lib/lexforge/official.functions';
type Project=Database['public']['Tables']['projects']['Row'];
type Document=Database['public']['Tables']['legal_documents']['Row'] | OfficialDoc;
type Amendment=Database['public']['Tables']['amendments']['Row'];
type Workspace={session:Session|null; projects:Project[]; documents:Document[]; amendments:Amendment[]; loading:boolean; openAuth:()=>void; refresh:()=>Promise<void>; search:string; setSearch:(s:string)=>void};
const WorkspaceContext=createContext<Workspace|null>(null);
export function useWorkspace(){const ctx=useContext(WorkspaceContext);if(!ctx)throw new Error('Workspace missing');return ctx;}
export function WorkspaceProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null);const [ready,setReady]=useState(false);const [open,setOpen]=useState(false);const [search,setSearch]=useState('');const qc=useQueryClient();
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setSession(data.session);setReady(true)});const {data}=supabase.auth.onAuthStateChange((_event,s)=>{setSession(s);setReady(true);if(s)setOpen(false)});return ()=>data.subscription.unsubscribe()},[]);
 const official=useQuery({queryKey:['official-corpus'],queryFn:()=>getOfficialCorpus(),staleTime:3600000});
 const query=useQuery({queryKey:['workspace',session?.user.id],enabled:!!session,queryFn:async()=>{
  const [p,d,a]=await Promise.all([supabase.from('projects').select().order('created_at',{ascending:false}).limit(100),supabase.from('legal_documents').select().order('created_at',{ascending:false}).limit(100),supabase.from('amendments').select().order('created_at',{ascending:false}).limit(100)]);
  if(p.error||d.error||a.error)throw new Error('Workspace could not be loaded.');return {projects:p.data??[],documents:d.data??[],amendments:a.data??[]};
 }});
 useEffect(()=>{if(query.error)toast.error(query.error.message)},[query.error]);
 const refresh=async()=>{await qc.invalidateQueries({queryKey:['workspace']})};
 return <WorkspaceContext.Provider value={{session,projects:session?query.data?.projects??[]:[],documents:[...(official.data??[]),...(session?query.data?.documents??[]:[])],amendments:session?query.data?.amendments??[]:[],loading:!ready||query.isLoading||official.isLoading,openAuth:()=>setOpen(true),refresh,search,setSearch}}>{children}<AuthDialog open={open} onOpenChange={setOpen}/></WorkspaceContext.Provider>;
}
function GoogleMark(){return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>}
function AuthDialog({open,onOpenChange}:{open:boolean;onOpenChange:(v:boolean)=>void}){
 const [mode,setMode]=useState<'login'|'signup'|'reset'>('login');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const f=new FormData(e.currentTarget);const email=String(f.get('email'));const password=String(f.get('password'));try{
  if(mode==='reset'){const r=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+'/settings'});if(r.error)throw r.error;toast.success('Check your email for a password reset link.');}
  else if(mode==='signup'){const r=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}});if(r.error)throw r.error;if(!r.data.session)toast.success('Check your email to confirm your account.');else onOpenChange(false)}
  else{const r=await supabase.auth.signInWithPassword({email,password});if(r.error)throw r.error;onOpenChange(false)}
 }catch(e){setError(e instanceof Error?e.message:'Sign-in failed.')}finally{setBusy(false)}}
 async function social(provider:'google'|'lovable'){const r=await lovable.auth.signInWithOAuth(provider,{redirect_uri:window.location.origin});if(r.error)setError(r.error.message)}
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-[420px]"><DialogHeader><div className="mb-3 flex size-11 items-center justify-center rounded-lg bg-accent text-primary"><ShieldCheck/></div><DialogTitle>{mode==='signup'?'Create your LexForge account':mode==='reset'?'Reset your password':'Welcome to LexForge'}</DialogTitle><DialogDescription>Your private compliance workspace.</DialogDescription></DialogHeader>{mode!=='reset'&&<div className="grid gap-2"><Button variant="outline" onClick={()=>social('google')}><GoogleMark/>Continue with Google</Button><Button variant="outline" onClick={()=>social('lovable')}><LovableMark/>Continue with Lovable</Button><div className="my-2 text-center text-xs text-muted-foreground">or continue with email</div></div>}<form onSubmit={submit} className="space-y-4"><label className="block"><span className="field-label">Email address</span><Input name="email" type="email" autoComplete="email" required/></label>{mode!=='reset'&&<label className="block"><span className="field-label">Password</span><Input name="password" type="password" autoComplete={mode==='signup'?'new-password':'current-password'} minLength={8} required/></label>}{error&&<p role="alert" className="text-xs text-destructive">{error}</p>}<Button disabled={busy} className="w-full">{busy&&<Loader2 className="animate-spin"/>}{mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'}</Button></form><div className="flex justify-between"><Button size="sm" variant="link" onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('')}}>{mode==='signup'?'Already have an account?':'Create an account'}</Button><Button size="sm" variant="link" onClick={()=>{setMode(mode==='reset'?'login':'reset');setError('')}}>{mode==='reset'?'Back to sign in':'Forgot password?'}</Button></div></DialogContent></Dialog>
}
