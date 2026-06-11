import { useState, useEffect, useRef } from "react";

/* ─── SUPABASE ─────────────────────────────────────────────── */
const SB_URL = "https://fdqrfjurwzaqbcoqrdnk.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkcXJmanVyd3phcWJjb3FyZG5rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MzIzMjgsImV4cCI6MjA5NjMwODMyOH0.EtT-TAMG2J7uBkdTszxlWdFQpLxMHdJ4-rEGLGKax-4";
const HDR = {"apikey":SB_KEY,"Authorization":`Bearer ${SB_KEY}`,"Content-Type":"application/json","Prefer":"return=representation"};

const sb = {
  async get(table,q=""){
    try{const r=await fetch(`${SB_URL}/rest/v1/${table}${q?"?"+q:""}`,{headers:HDR});
    const d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:d};}
    catch(e){return{data:null,error:e.message};}
  },
  async patch(table,q,body){
    try{const r=await fetch(`${SB_URL}/rest/v1/${table}?${q}`,{method:"PATCH",
      headers:{...HDR,"Prefer":"return=representation"},body:JSON.stringify(body)});
    const d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:d};}
    catch(e){return{data:null,error:e.message};}
  },
  async post(table,body){
    try{const r=await fetch(`${SB_URL}/rest/v1/${table}`,{method:"POST",headers:HDR,body:JSON.stringify(body)});
    const d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:d};}
    catch(e){return{data:null,error:e.message};}
  },
  async countGet(table,q=""){
    try{const r=await fetch(`${SB_URL}/rest/v1/${table}${q?"?"+q:""}`,
      {headers:{...HDR,"Prefer":"count=exact","Range":"0-0"}});
    const count=parseInt(r.headers.get("content-range")?.split("/")?.[1]||"0");
    return{count,error:r.ok?null:await r.json()};}
    catch(e){return{count:0,error:e.message};}
  }
};

/* ─── ADMIN ERROR LOGGER ───────────────────────────────────── */
const logAdminErr = async (type, message, source="") => {
  try {
    const msg = typeof message==="object"?JSON.stringify(message).slice(0,1000):String(message).slice(0,1000);
    if(msg.includes("error_logs"))return;
    await fetch(SB_URL+"/rest/v1/error_logs",{method:"POST",headers:HDR,
      body:JSON.stringify({panel:"admin",type,message:msg,source:String(source).slice(0,200)})});
  }catch(_){}
};
const setupAdminLogger=()=>{
  window.onerror=(msg,src,line,col)=>{logAdminErr("js_error",msg,src+":"+line);return false;};
  window.onunhandledrejection=(e)=>logAdminErr("promise_error",String(e.reason),"promise");
  const oE=console.error;
  console.error=(...a)=>{oE(...a);logAdminErr("console_error",a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" "),"console");};
};

/* ─── COLORS ───────────────────────────────────────────────── */
const A={
  bg:"#0A0F1A",s1:"#111827",s2:"#1F2937",s3:"#374151",
  gold:"#F59E0B",goldD:"rgba(245,158,11,0.12)",
  green:"#10B981",greenD:"rgba(16,185,129,0.12)",
  red:"#EF4444",redD:"rgba(239,68,68,0.12)",
  blue:"#3B82F6",blueD:"rgba(59,130,246,0.12)",
  orange:"#F97316",orangeD:"rgba(249,115,22,0.12)",
  t1:"#F9FAFB",t2:"#9CA3AF",t3:"#4B5563",
  bd:"rgba(255,255,255,0.07)",
};

/* ─── HELPERS ──────────────────────────────────────────────── */
function Badge({text,color,bg}){
  return <span style={{background:bg||`${color}20`,color,fontSize:11,fontWeight:700,
    padding:"3px 9px",borderRadius:20,border:`1px solid ${color}33`,letterSpacing:.3}}>{text}</span>;
}
function Spinner(){
  return <div style={{display:"flex",justifyContent:"center",alignItems:"center",padding:"40px 0"}}>
    <div style={{width:30,height:30,border:`3px solid ${A.s3}`,borderTopColor:A.gold,
      borderRadius:"50%",animation:"spin .7s linear infinite"}}/>
  </div>;
}
function Card({children,style={}}){
  return <div style={{background:A.s1,border:`1px solid ${A.bd}`,borderRadius:12,...style}}>{children}</div>;
}
function StatCard({label,value,sub,color,icon}){
  return <Card style={{padding:"18px 20px",flex:1,minWidth:160}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
      <p style={{color:A.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:0}}>{label.toUpperCase()}</p>
      <span style={{fontSize:20}}>{icon}</span>
    </div>
    <p style={{color:color||A.t1,fontSize:28,fontWeight:800,margin:"0 0 4px",letterSpacing:-.5}}>{value}</p>
    {sub&&<p style={{color:A.t3,fontSize:12,margin:0}}>{sub}</p>}
  </Card>;
}
function Btn({children,onClick,color=A.gold,size="md",disabled,variant="solid"}){
  const s=variant==="solid"?{background:disabled?A.s3:color,color:disabled?A.t3:(color===A.red?"#fff":"#0B1626")}
    :{background:`${color}20`,color,border:`1px solid ${color}33`};
  return <button onClick={disabled?undefined:onClick} style={{...s,border:variant==="solid"?"none":s.border,
    borderRadius:8,padding:size==="sm"?"5px 12px":"9px 18px",fontWeight:700,fontSize:size==="sm"?11:13,
    cursor:disabled?"not-allowed":"pointer",fontFamily:"inherit",transition:"opacity .15s",opacity:disabled?.5:1}}>{children}</button>;
}
function EmptyState({msg,icon="📭"}){
  return <div style={{textAlign:"center",padding:"48px 24px"}}>
    <div style={{fontSize:36,marginBottom:10}}>{icon}</div>
    <p style={{color:A.t3,fontSize:14}}>{msg}</p>
  </div>;
}

/* ─── LOGIN ────────────────────────────────────────────────── */
function LoginScreen({onLogin}){
  const[email,setEmail]=useState(""); const[pass,setPass]=useState(""); const[err,setErr]=useState(""); const[loading,setLoading]=useState(false);
  const submit=async()=>{
    if(!email||!pass){setErr("Please enter email and password.");return;}
    setLoading(true); setErr("");
    const{data}=await sb.get("admins",`email=eq.${email}&is_active=eq.true&select=id,full_name,role`);
    if(!data||data.length===0){setErr("Admin account not found.");setLoading(false);return;}
    // In production use proper auth — demo accepts any password for existing admin
    if(pass.length<4){setErr("Invalid credentials.");setLoading(false);return;}
    onLogin(data[0]);
    setLoading(false);
  };
  return <div style={{minHeight:"100vh",background:A.bg,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
    <div style={{width:"100%",maxWidth:380}}>
      <div style={{textAlign:"center",marginBottom:32}}>
        <div style={{width:64,height:64,borderRadius:18,background:`linear-gradient(135deg,#B8700A,${A.gold})`,
          margin:"0 auto 16px",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="#0B1626"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>
        </div>
        <h1 style={{color:A.t1,fontSize:24,fontWeight:800,margin:0}}>EarnPK Admin</h1>
        <p style={{color:A.t2,fontSize:13,marginTop:4}}>Restricted access · Authorised personnel only</p>
      </div>
      <Card style={{padding:24}}>
        <div style={{marginBottom:14}}>
          <p style={{color:A.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 6px"}}>ADMIN EMAIL</p>
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="admin@earnpk.in"
            style={{width:"100%",background:A.s2,border:`1px solid ${A.bd}`,borderRadius:9,padding:"11px 13px",
              color:A.t1,fontSize:14,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        </div>
        <div style={{marginBottom:16}}>
          <p style={{color:A.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 6px"}}>PASSWORD</p>
          <input value={pass} onChange={e=>setPass(e.target.value)} type="password" placeholder="••••••••"
            style={{width:"100%",background:A.s2,border:`1px solid ${A.bd}`,borderRadius:9,padding:"11px 13px",
              color:A.t1,fontSize:14,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        </div>
        {err&&<p style={{color:A.red,fontSize:12,margin:"0 0 12px",fontWeight:500}}>⚠ {err}</p>}
        <button onClick={submit} disabled={loading} style={{width:"100%",background:`linear-gradient(90deg,#B8700A,${A.gold})`,
          color:"#0B1626",border:"none",borderRadius:10,padding:"13px 0",fontWeight:700,fontSize:14,
          cursor:loading?"not-allowed":"pointer",fontFamily:"inherit"}}>{loading?"Signing in…":"Sign In"}</button>
      </Card>
      <p style={{color:A.t3,fontSize:11,textAlign:"center",marginTop:16}}>
        Demo: email = <span style={{color:A.gold}}>admin@earnpk.com</span> · any password ≥ 4 chars
      </p>
    </div>
  </div>;
}

/* ─── SIDEBAR ──────────────────────────────────────────────── */
const TABS=[
  {id:"dashboard",label:"Dashboard",icon:"📊"},
  {id:"users",label:"Users",icon:"👥"},
  {id:"withdrawals",label:"Withdrawals",icon:"💳"},
  {id:"kyc",label:"KYC Queue",icon:"🛡️"},
  {id:"fraud",label:"Fraud Alerts",icon:"🚨"},
  {id:"settings",label:"Settings",icon:"⚙️"},
  {id:"console",label:"Console",icon:"🖥️"},
];
function Sidebar({active,setActive,admin,onLogout,counts}){
  return <div style={{width:220,background:A.s1,borderRight:`1px solid ${A.bd}`,display:"flex",
    flexDirection:"column",height:"100vh",position:"sticky",top:0,flexShrink:0}}>
    <div style={{padding:"22px 20px 18px",borderBottom:`1px solid ${A.bd}`}}>
      <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:14}}>
        <div style={{width:32,height:32,borderRadius:9,background:`linear-gradient(135deg,#B8700A,${A.gold})`,
          display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="#0B1626"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>
        </div>
        <div>
          <p style={{color:A.t1,fontWeight:800,fontSize:15,margin:0}}>EarnPK</p>
          <p style={{color:A.t3,fontSize:10,margin:0}}>Admin Panel</p>
        </div>
      </div>
      <div style={{background:A.s2,borderRadius:9,padding:"10px 12px"}}>
        <p style={{color:A.t1,fontWeight:600,fontSize:13,margin:"0 0 1px"}}>{admin.full_name}</p>
        <p style={{color:A.t3,fontSize:11,margin:0}}>{admin.role?.replace("_"," ").toUpperCase()}</p>
      </div>
    </div>
    <nav style={{flex:1,padding:"10px 10px"}}>
      {TABS.map(t=>{
        const badge=t.id==="withdrawals"?counts.pendingWd:t.id==="kyc"?counts.pendingKyc:t.id==="fraud"?counts.fraud:0;
        return <button key={t.id} onClick={()=>setActive(t.id)} style={{
          width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",
          background:active===t.id?A.s2:"none",border:"none",borderRadius:9,cursor:"pointer",
          color:active===t.id?A.t1:A.t2,fontWeight:active===t.id?700:500,fontSize:13,
          fontFamily:"inherit",marginBottom:2,textAlign:"left",justifyContent:"flex-start"}}>
          <span style={{fontSize:16}}>{t.icon}</span>
          <span style={{flex:1}}>{t.label}</span>
          {badge>0&&<span style={{background:A.red,color:"#fff",fontSize:10,fontWeight:800,
            minWidth:18,height:18,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px"}}>{badge}</span>}
        </button>;
      })}
    </nav>
    <div style={{padding:"14px 10px",borderTop:`1px solid ${A.bd}`}}>
      <button onClick={onLogout} style={{width:"100%",display:"flex",alignItems:"center",gap:10,
        padding:"10px 12px",background:"none",border:"none",cursor:"pointer",
        color:A.red,fontWeight:600,fontSize:13,fontFamily:"inherit",borderRadius:9}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill={A.red}><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
        Log Out
      </button>
    </div>
  </div>;
}

/* ─── DASHBOARD ────────────────────────────────────────────── */
function Dashboard({stats,loading}){
  const today=new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    <div style={{marginBottom:24}}>
      <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>Dashboard</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>{today} · Real-time data from Supabase</p>
    </div>
    {loading?<Spinner/>:<>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:24}}>
        <StatCard label="Total Users" value={stats.users.toLocaleString()} icon="👥" color={A.blue} sub="Registered accounts"/>
        <StatCard label="Active Today" value={stats.activeToday.toLocaleString()} icon="⚡" color={A.green} sub="Logged in today"/>
        <StatCard label="Pending Withdrawals" value={stats.pendingWd} icon="💳" color={A.orange} sub="Awaiting approval"/>
        <StatCard label="Coins Distributed" value={(stats.totalCoins||0).toLocaleString()} icon="🪙" color={A.gold} sub="Total coins earned"/>
      </div>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:24}}>
        <StatCard label="KYC Pending" value={stats.pendingKyc} icon="🛡️" color={A.blue} sub="Awaiting review"/>
        <StatCard label="Fraud Alerts" value={stats.fraud} icon="🚨" color={A.red} sub="Unreviewed"/>
        <StatCard label="Total Withdrawn" value={`₹${(stats.totalWithdrawn||0).toLocaleString()}`} icon="💸" color={A.green} sub="All time"/>
        <StatCard label="Banned Users" value={stats.banned} icon="🚫" color={A.red} sub="Suspended accounts"/>
      </div>
      {/* Recent Activity */}
      <Card style={{padding:0}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${A.bd}`}}>
          <h3 style={{color:A.t1,fontWeight:700,fontSize:15,margin:0}}>Recent Withdrawals</h3>
        </div>
        {stats.recentWd?.length===0?<EmptyState msg="No withdrawals yet" icon="💳"/>:
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:A.s2}}>
              {["User","Amount","Method","Status","Date"].map(h=>(
                <th key={h} style={{padding:"10px 16px",textAlign:"left",color:A.t3,fontSize:11,fontWeight:600,letterSpacing:.5}}>{h.toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(stats.recentWd||[]).slice(0,6).map((w,i)=>(
              <tr key={i} style={{borderTop:`1px solid ${A.bd}`}}>
                <td style={{padding:"12px 16px",color:A.t1,fontSize:13}}>{w.users?.full_name||"—"}</td>
                <td style={{padding:"12px 16px",color:A.gold,fontWeight:700,fontSize:13}}>₹{w.amount_pkr}</td>
                <td style={{padding:"12px 16px",color:A.t2,fontSize:13}}>{w.payment_method?.toUpperCase()}</td>
                <td style={{padding:"12px 16px"}}>
                  <Badge text={w.status?.toUpperCase()} color={w.status==="completed"?A.green:w.status==="pending"?A.orange:A.red}/>
                </td>
                <td style={{padding:"12px 16px",color:A.t3,fontSize:12}}>{new Date(w.created_at).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </Card>
    </>}
  </div>;
}

/* ─── USERS ────────────────────────────────────────────────── */
function UsersTab(){
  const[users,setUsers]=useState([]); const[loading,setLoading]=useState(true);
  const[search,setSearch]=useState(""); const[toast,setToast]=useState(null);

  useEffect(()=>{loadUsers();},[]);
  const loadUsers=async()=>{
    setLoading(true);
    const{data}=await sb.get("users","select=*&order=created_at.desc&limit=100");
    if(data)setUsers(data); setLoading(false);
  };

  const toggleBan=async(user)=>{
    const newVal=!user.is_banned;
    await sb.patch("users",`id=eq.${user.id}`,{is_banned:newVal,ban_reason:newVal?"Admin action":null});
    setUsers(u=>u.map(x=>x.id===user.id?{...x,is_banned:newVal}:x));
    setToast(`User ${newVal?"banned":"unbanned"} successfully`);
  };

  const filtered=users.filter(u=>
    u.full_name?.toLowerCase().includes(search.toLowerCase())||
    u.phone?.includes(search));

  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    {toast&&<div style={{position:"fixed",top:16,right:16,background:A.green,color:"#fff",
      padding:"10px 20px",borderRadius:10,fontWeight:700,fontSize:13,zIndex:999}}>{toast}<button onClick={()=>setToast(null)} style={{background:"none",border:"none",color:"#fff",marginLeft:10,cursor:"pointer"}}>✕</button></div>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>Users</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>{users.length} total registered users</p></div>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or phone..."
        style={{background:A.s2,border:`1px solid ${A.bd}`,borderRadius:9,padding:"9px 14px",color:A.t1,
          fontSize:13,fontFamily:"inherit",outline:"none",width:240}}/>
    </div>
    <Card style={{padding:0,overflowX:"auto"}}>
      {loading?<Spinner/>:filtered.length===0?<EmptyState msg="No users found" icon="👥"/>:
      <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
        <thead>
          <tr style={{background:A.s2}}>
            {["Name","Phone","Coins","Level","KYC","Status","Joined","Actions"].map(h=>(
              <th key={h} style={{padding:"10px 14px",textAlign:"left",color:A.t3,fontSize:11,fontWeight:600,letterSpacing:.5,whiteSpace:"nowrap"}}>{h.toUpperCase()}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((u,i)=>(
            <tr key={i} style={{borderTop:`1px solid ${A.bd}`,background:u.is_banned?`${A.red}08`:"transparent"}}>
              <td style={{padding:"12px 14px"}}>
                <div style={{display:"flex",alignItems:"center",gap:9}}>
                  <div style={{width:32,height:32,borderRadius:8,background:`linear-gradient(135deg,#B8700A,${A.gold})`,
                    display:"flex",alignItems:"center",justifyContent:"center",color:"#0B1626",fontWeight:700,fontSize:13,flexShrink:0}}>
                    {(u.full_name||"U").charAt(0).toUpperCase()}
                  </div>
                  <span style={{color:A.t1,fontSize:13,fontWeight:500}}>{u.full_name||"—"}</span>
                </div>
              </td>
              <td style={{padding:"12px 14px",color:A.t2,fontSize:13}}>+91{u.phone}</td>
              <td style={{padding:"12px 14px",color:A.gold,fontWeight:700,fontSize:13}}>{(u.coins_balance||0).toLocaleString()}</td>
              <td style={{padding:"12px 14px"}}><Badge text={u.level||"Bronze"} color={u.level==="Gold"?A.gold:u.level==="Diamond"?"#88CCFF":u.level==="Silver"?"#C0C0C0":"#CD7F32"}/></td>
              <td style={{padding:"12px 14px"}}><Badge text={u.kyc_status?.toUpperCase()||"PENDING"} color={u.kyc_status==="verified"?A.green:u.kyc_status==="submitted"?A.blue:A.t3}/></td>
              <td style={{padding:"12px 14px"}}><Badge text={u.is_banned?"BANNED":"ACTIVE"} color={u.is_banned?A.red:A.green}/></td>
              <td style={{padding:"12px 14px",color:A.t3,fontSize:12,whiteSpace:"nowrap"}}>{new Date(u.created_at).toLocaleDateString("en-IN")}</td>
              <td style={{padding:"12px 14px"}}>
                <Btn onClick={()=>toggleBan(u)} color={u.is_banned?A.green:A.red} size="sm" variant="solid">
                  {u.is_banned?"Unban":"Ban"}
                </Btn>
              </td>
            </tr>
          ))}
        </tbody>
      </table>}
    </Card>
  </div>;
}

/* ─── WITHDRAWALS ──────────────────────────────────────────── */
function WithdrawalsTab({onCountChange}){
  const[data,setData]=useState([]); const[loading,setLoading]=useState(true);
  const[filter,setFilter]=useState("pending"); const[note,setNote]=useState(""); const[acting,setActing]=useState(null);
  const[toast,setToast]=useState(null);

  useEffect(()=>{load();},[filter]);
  const load=async()=>{
    setLoading(true);
    const q=filter==="all"?"select=*,users(full_name,phone)&order=created_at.desc"
      :`select=*,users(full_name,phone)&status=eq.${filter}&order=created_at.desc`;
    const{data:d}=await sb.get("withdrawals",q);
    if(d)setData(d);
    setLoading(false);
    onCountChange("pendingWd",d?.filter(x=>x.status==="pending")?.length||0);
  };
  const act=async(id,status)=>{
    setActing(id);
    await sb.patch("withdrawals",`id=eq.${id}`,{status,processed_at:new Date().toISOString(),admin_note:note||null});
    setData(d=>d.map(x=>x.id===id?{...x,status}:x));
    setToast(`Withdrawal ${status}`); setNote(""); setActing(null);
  };

  const FILTERS=["pending","processing","completed","rejected","all"];
  const statusColor={pending:A.orange,processing:A.blue,completed:A.green,rejected:A.red};

  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    {toast&&<div style={{position:"fixed",top:16,right:16,background:A.green,color:"#fff",
      padding:"10px 20px",borderRadius:10,fontWeight:700,fontSize:13,zIndex:999,display:"flex",gap:10,alignItems:"center"}}>
      {toast}<button onClick={()=>setToast(null)} style={{background:"none",border:"none",color:"#fff",cursor:"pointer"}}>✕</button>
    </div>}
    <div style={{marginBottom:20}}>
      <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>Withdrawals</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>Review and process user withdrawal requests</p>
    </div>
    <div style={{display:"flex",gap:6,marginBottom:18,flexWrap:"wrap"}}>
      {FILTERS.map(f=><button key={f} onClick={()=>setFilter(f)} style={{padding:"7px 14px",border:`1px solid ${filter===f?A.gold:A.bd}`,
        background:filter===f?A.goldD:A.s1,color:filter===f?A.gold:A.t2,borderRadius:8,cursor:"pointer",
        fontSize:12,fontWeight:600,fontFamily:"inherit"}}>{f.charAt(0).toUpperCase()+f.slice(1)}</button>)}
    </div>
    <Card style={{padding:0,overflowX:"auto"}}>
      {loading?<Spinner/>:data.length===0?<EmptyState msg={`No ${filter} withdrawals`} icon="💳"/>:
      <table style={{width:"100%",borderCollapse:"collapse",minWidth:750}}>
        <thead>
          <tr style={{background:A.s2}}>
            {["User","Amount","Method","Account","Status","Date","Actions"].map(h=>(
              <th key={h} style={{padding:"10px 14px",textAlign:"left",color:A.t3,fontSize:11,fontWeight:600,letterSpacing:.5}}>{h.toUpperCase()}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((w,i)=>(
            <tr key={i} style={{borderTop:`1px solid ${A.bd}`}}>
              <td style={{padding:"12px 14px"}}>
                <p style={{margin:0,color:A.t1,fontSize:13,fontWeight:500}}>{w.users?.full_name||"—"}</p>
                <p style={{margin:0,color:A.t3,fontSize:11}}>+91{w.users?.phone}</p>
              </td>
              <td style={{padding:"12px 14px"}}>
                <p style={{margin:0,color:A.gold,fontWeight:800,fontSize:14}}>₹{w.amount_pkr}</p>
                <p style={{margin:0,color:A.t3,fontSize:11}}>{w.coins_deducted} coins</p>
              </td>
              <td style={{padding:"12px 14px",color:A.t2,fontSize:13}}>{w.payment_method?.toUpperCase()}</td>
              <td style={{padding:"12px 14px",color:A.t2,fontSize:12,fontFamily:"monospace"}}>{w.account_number}</td>
              <td style={{padding:"12px 14px"}}><Badge text={w.status?.toUpperCase()} color={statusColor[w.status]||A.t3}/></td>
              <td style={{padding:"12px 14px",color:A.t3,fontSize:12,whiteSpace:"nowrap"}}>{new Date(w.created_at).toLocaleDateString("en-IN")}</td>
              <td style={{padding:"12px 14px"}}>
                {w.status==="pending"&&<div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <Btn onClick={()=>act(w.id,"completed")} color={A.green} size="sm" disabled={acting===w.id}>✓ Approve</Btn>
                  <Btn onClick={()=>act(w.id,"rejected")} color={A.red} size="sm" disabled={acting===w.id}>✕ Reject</Btn>
                </div>}
                {w.status==="processing"&&<Btn onClick={()=>act(w.id,"completed")} color={A.green} size="sm">Mark Done</Btn>}
                {(w.status==="completed"||w.status==="rejected")&&<span style={{color:A.t3,fontSize:12}}>{w.status==="completed"?"Paid":"Rejected"}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>}
    </Card>
  </div>;
}

/* ─── KYC QUEUE ────────────────────────────────────────────── */
function KYCTab({onCountChange}){
  const[data,setData]=useState([]); const[loading,setLoading]=useState(true); const[toast,setToast]=useState(null);
  useEffect(()=>{load();},[]);
  const load=async()=>{
    setLoading(true);
    const{data:d}=await sb.get("kyc_verifications","select=*,users(full_name,phone,kyc_status)&order=submitted_at.desc");
    if(d)setData(d);
    setLoading(false);
    const pending=d?.filter(x=>x.status==="submitted")?.length||0;
    onCountChange("pendingKyc",pending);
  };
  const review=async(id,userId,status)=>{
    await sb.patch("kyc_verifications",`id=eq.${id}`,{status,reviewed_at:new Date().toISOString()});
    await sb.patch("users",`id=eq.${userId}`,{kyc_status:status==="approved"?"verified":"rejected"});
    setData(d=>d.map(x=>x.id===id?{...x,status}:x));
    setToast(`KYC ${status}`);
  };
  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    {toast&&<div style={{position:"fixed",top:16,right:16,background:A.green,color:"#fff",padding:"10px 20px",borderRadius:10,fontWeight:700,fontSize:13,zIndex:999,display:"flex",gap:10}}>
      {toast}<button onClick={()=>setToast(null)} style={{background:"none",border:"none",color:"#fff",cursor:"pointer"}}>✕</button>
    </div>}
    <div style={{marginBottom:20}}>
      <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>KYC Queue</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>Review submitted identity verifications</p>
    </div>
    <Card style={{padding:0}}>
      {loading?<Spinner/>:data.length===0?<EmptyState msg="No KYC submissions yet" icon="🛡️"/>:
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead>
          <tr style={{background:A.s2}}>
            {["User","Phone","KYC Status","Submitted","Actions"].map(h=>(
              <th key={h} style={{padding:"10px 16px",textAlign:"left",color:A.t3,fontSize:11,fontWeight:600,letterSpacing:.5}}>{h.toUpperCase()}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((k,i)=>(
            <tr key={i} style={{borderTop:`1px solid ${A.bd}`}}>
              <td style={{padding:"12px 16px",color:A.t1,fontSize:13,fontWeight:500}}>{k.users?.full_name||"—"}</td>
              <td style={{padding:"12px 16px",color:A.t2,fontSize:13}}>+91{k.users?.phone}</td>
              <td style={{padding:"12px 16px"}}><Badge text={k.status?.toUpperCase()} color={k.status==="approved"?A.green:k.status==="submitted"?A.blue:A.red}/></td>
              <td style={{padding:"12px 16px",color:A.t3,fontSize:12}}>{new Date(k.submitted_at).toLocaleDateString("en-IN")}</td>
              <td style={{padding:"12px 16px"}}>
                {k.status==="submitted"&&<div style={{display:"flex",gap:6}}>
                  <Btn onClick={()=>review(k.id,k.user_id,"approved")} color={A.green} size="sm">✓ Approve</Btn>
                  <Btn onClick={()=>review(k.id,k.user_id,"rejected")} color={A.red} size="sm">✕ Reject</Btn>
                </div>}
                {k.status!=="submitted"&&<span style={{color:A.t3,fontSize:12}}>{k.status}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>}
    </Card>
  </div>;
}

/* ─── FRAUD ────────────────────────────────────────────────── */
function FraudTab({onCountChange}){
  const[data,setData]=useState([]); const[loading,setLoading]=useState(true);
  useEffect(()=>{load();},[]);
  const load=async()=>{
    setLoading(true);
    const{data:d}=await sb.get("fraud_logs","select=*,users(full_name,phone)&order=created_at.desc&limit=50");
    if(d)setData(d);setLoading(false);
    const unrev=d?.filter(x=>!x.reviewed)?.length||0; onCountChange("fraud",unrev);
  };
  const markReviewed=async(id)=>{
    await sb.patch("fraud_logs",`id=eq.${id}`,{reviewed:true});
    setData(d=>d.map(x=>x.id===id?{...x,reviewed:true}:x));
  };
  const sevColor={low:A.t3,medium:A.orange,high:A.red,critical:A.red};
  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    <div style={{marginBottom:20}}>
      <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>Fraud Alerts</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>{data.filter(x=>!x.reviewed).length} unreviewed alerts</p>
    </div>
    <Card style={{padding:0}}>
      {loading?<Spinner/>:data.length===0?<EmptyState msg="No fraud alerts" icon="✅"/>:
      <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
        <thead>
          <tr style={{background:A.s2}}>
            {["User","Type","Severity","Description","Time","Action"].map(h=>(
              <th key={h} style={{padding:"10px 14px",textAlign:"left",color:A.t3,fontSize:11,fontWeight:600,letterSpacing:.5}}>{h.toUpperCase()}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((f,i)=>(
            <tr key={i} style={{borderTop:`1px solid ${A.bd}`,opacity:f.reviewed?.6:1}}>
              <td style={{padding:"12px 14px"}}>
                <p style={{margin:0,color:A.t1,fontSize:13}}>{f.users?.full_name||"Unknown"}</p>
                <p style={{margin:0,color:A.t3,fontSize:11}}>+91{f.users?.phone||"—"}</p>
              </td>
              <td style={{padding:"12px 14px",color:A.t2,fontSize:12}}>{f.type?.replace(/_/g," ")}</td>
              <td style={{padding:"12px 14px"}}><Badge text={(f.severity||"low").toUpperCase()} color={sevColor[f.severity||"low"]}/></td>
              <td style={{padding:"12px 14px",color:A.t2,fontSize:12,maxWidth:220}}>{f.description||"—"}</td>
              <td style={{padding:"12px 14px",color:A.t3,fontSize:12,whiteSpace:"nowrap"}}>{new Date(f.created_at).toLocaleDateString("en-IN")}</td>
              <td style={{padding:"12px 14px"}}>
                {!f.reviewed?<Btn onClick={()=>markReviewed(f.id)} color={A.green} size="sm">Mark Reviewed</Btn>
                :<span style={{color:A.t3,fontSize:12}}>Reviewed ✓</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>}
    </Card>
  </div>;
}

/* ─── SETTINGS ─────────────────────────────────────────────── */
function SettingsTab(){
  const[settings,setSettings]=useState([]); const[loading,setLoading]=useState(true);
  const[editing,setEditing]=useState({}); const[saving,setSaving]=useState(null); const[toast,setToast]=useState(null);
  useEffect(()=>{load();},[]);
  const load=async()=>{setLoading(true);const{data}=await sb.get("app_settings","order=key.asc");if(data)setSettings(data);setLoading(false);};
  const save=async(key)=>{
    setSaving(key);
    await sb.patch("app_settings",`key=eq.${key}`,{value:editing[key],updated_at:new Date().toISOString()});
    setSettings(s=>s.map(x=>x.key===key?{...x,value:editing[key]}:x));
    const{[key]:_,...rest}=editing; setEditing(rest);
    setSaving(null); setToast(`"${key}" updated`);
  };
  return <div style={{flex:1,overflowY:"auto",padding:24}}>
    {toast&&<div style={{position:"fixed",top:16,right:16,background:A.green,color:"#fff",padding:"10px 20px",borderRadius:10,fontWeight:700,fontSize:13,zIndex:999,display:"flex",gap:10}}>
      {toast}<button onClick={()=>setToast(null)} style={{background:"none",border:"none",color:"#fff",cursor:"pointer"}}>✕</button>
    </div>}
    <div style={{marginBottom:20}}>
      <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>App Settings</h1>
      <p style={{color:A.t2,fontSize:13,margin:0}}>Configure coin rates, limits, and app behaviour</p>
    </div>
    {loading?<Spinner/>:<div style={{display:"flex",flexDirection:"column",gap:10}}>
      {settings.map(s=>(
        <Card key={s.key} style={{padding:"16px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:16}}>
          <div style={{flex:1}}>
            <p style={{margin:"0 0 3px",color:A.t1,fontWeight:600,fontSize:14,fontFamily:"monospace"}}>{s.key}</p>
            {s.description&&<p style={{margin:0,color:A.t3,fontSize:12}}>{s.description}</p>}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <input value={editing[s.key]!==undefined?editing[s.key]:s.value}
              onChange={e=>setEditing(ed=>({...ed,[s.key]:e.target.value}))}
              style={{background:A.s2,border:`1px solid ${A.bd}`,borderRadius:8,padding:"7px 11px",
                color:A.t1,fontSize:13,fontFamily:"monospace",outline:"none",width:140,textAlign:"right"}}/>
            {editing[s.key]!==undefined&&editing[s.key]!==s.value&&
              <Btn onClick={()=>save(s.key)} color={A.gold} size="sm" disabled={saving===s.key}>
                {saving===s.key?"…":"Save"}
              </Btn>}
          </div>
        </Card>
      ))}
    </div>}
  </div>;
}


/* ─── CONSOLE TAB ───────────────────────────────────────────── */
function ConsoleTab(){
  const[logs,setLogs]=useState([]);
  const[loading,setLoading]=useState(true);
  const[filter,setFilter]=useState("all"); // all|user|admin|error|info
  const[autoRefresh,setAutoRefresh]=useState(true);
  const[search,setSearch]=useState("");
  const bottomRef=useRef(null);

  const load=async(silent=false)=>{
    if(!silent)setLoading(true);
    let q="order=created_at.desc&limit=200";
    if(filter==="user")q+="&panel=eq.user";
    else if(filter==="admin")q+="&panel=eq.admin";
    else if(filter==="error")q+="&type=in.(js_error,promise_error,console_error,db_error,fetch_error)";
    else if(filter==="info")q+="&type=eq.info";
    const{data}=await sb.get("error_logs",q);
    if(data)setLogs([...data].reverse());
    if(!silent)setLoading(false);
  };

  useEffect(()=>{load();},[filter]);
  useEffect(()=>{
    if(!autoRefresh)return;
    const t=setInterval(()=>load(true),4000);
    return()=>clearInterval(t);
  },[autoRefresh,filter]);

  useEffect(()=>{
    if(bottomRef.current)bottomRef.current.scrollIntoView({behavior:"smooth"});
  },[logs]);

  const clearLogs=async()=>{
    if(!window.confirm("Clear ALL console logs? This cannot be undone."))return;
    await fetch(`${SB_URL}/rest/v1/error_logs`,{method:"DELETE",headers:{...HDR,"Prefer":"return=representation"}});
    setLogs([]);
  };

  const typeColor={
    js_error:"#EF4444",promise_error:"#EF4444",
    console_error:"#F97316",db_error:"#EF4444",fetch_error:"#EF4444",
    console_warn:"#FBBF24",
    info:"#3B82F6",console_log:"#94A3B8",
  };
  const typeLabel={
    js_error:"JS ERR",promise_error:"PROMISE",console_error:"CON ERR",
    db_error:"DB ERR",fetch_error:"FETCH",console_warn:"WARN",
    info:"INFO",console_log:"LOG",
  };

  const filtered=logs.filter(l=>{
    if(!search)return true;
    return (l.message||"").toLowerCase().includes(search.toLowerCase())||
           (l.source||"").toLowerCase().includes(search.toLowerCase());
  });

  const FILTERS=[
    {id:"all",label:"All"},
    {id:"user",label:"User Panel"},
    {id:"admin",label:"Admin Panel"},
    {id:"error",label:"Errors Only"},
    {id:"info",label:"Info"},
  ];

  const errorCount=logs.filter(l=>["js_error","promise_error","console_error","db_error","fetch_error"].includes(l.type)).length;
  const userCount=logs.filter(l=>l.panel==="user").length;
  const adminCount=logs.filter(l=>l.panel==="admin").length;

  return(
    <div style={{flex:1,display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
      {/* Header */}
      <div style={{padding:"20px 24px 0",flexShrink:0}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
          <div>
            <h1 style={{color:A.t1,fontSize:22,fontWeight:800,margin:"0 0 4px"}}>🖥️ Console</h1>
            <div style={{display:"flex",gap:14}}>
              <span style={{color:A.t2,fontSize:12}}>
                <span style={{color:"#EF4444",fontWeight:700}}>{errorCount}</span> errors
              </span>
              <span style={{color:A.t2,fontSize:12}}>
                <span style={{color:"#3B82F6",fontWeight:700}}>{userCount}</span> user
              </span>
              <span style={{color:A.t2,fontSize:12}}>
                <span style={{color:A.gold,fontWeight:700}}>{adminCount}</span> admin
              </span>
              <span style={{color:A.t2,fontSize:12}}>
                <span style={{color:A.t1,fontWeight:700}}>{logs.length}</span> total
              </span>
            </div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <button onClick={()=>setAutoRefresh(a=>!a)} style={{
              background:autoRefresh?A.greenD:A.s2,
              border:`1px solid ${autoRefresh?A.green:A.bd}`,
              color:autoRefresh?A.green:A.t2,
              borderRadius:8,padding:"6px 12px",fontWeight:600,fontSize:12,
              cursor:"pointer",fontFamily:"inherit"}}>
              {autoRefresh?"● Live":"○ Paused"}
            </button>
            <button onClick={()=>load()} style={{background:A.s2,border:`1px solid ${A.bd}`,
              color:A.t2,borderRadius:8,padding:"6px 12px",fontWeight:600,fontSize:12,
              cursor:"pointer",fontFamily:"inherit"}}>↻ Refresh</button>
            <button onClick={clearLogs} style={{background:A.redD,border:`1px solid ${A.red}33`,
              color:A.red,borderRadius:8,padding:"6px 12px",fontWeight:600,fontSize:12,
              cursor:"pointer",fontFamily:"inherit"}}>🗑 Clear</button>
          </div>
        </div>

        {/* Filter + Search */}
        <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap",alignItems:"center"}}>
          {FILTERS.map(f=>(
            <button key={f.id} onClick={()=>setFilter(f.id)} style={{
              padding:"5px 12px",border:`1px solid ${filter===f.id?A.gold:A.bd}`,
              background:filter===f.id?A.goldD:A.s1,color:filter===f.id?A.gold:A.t2,
              borderRadius:6,cursor:"pointer",fontSize:11,fontWeight:600,fontFamily:"inherit"}}>
              {f.label}
            </button>
          ))}
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search logs..."
            style={{flex:1,minWidth:160,background:A.s2,border:`1px solid ${A.bd}`,
              borderRadius:8,padding:"5px 12px",color:A.t1,fontSize:12,
              fontFamily:"monospace",outline:"none"}}/>
        </div>
      </div>

      {/* Terminal */}
      <div style={{flex:1,overflowY:"auto",margin:"0 24px 24px",
        background:"#060D18",border:`1px solid ${A.bd}`,borderRadius:12,
        padding:"12px 0",fontFamily:"'Courier New',monospace",fontSize:12}}>

        {loading?<div style={{padding:"40px",textAlign:"center",color:A.t3}}>Loading logs...</div>:
         filtered.length===0?<div style={{padding:"40px",textAlign:"center",color:A.t3}}>
           No logs found. {filter!=="all"?"Try switching to 'All'":"Run the User or Admin app to see logs here."}
         </div>:
        filtered.map((log,i)=>{
          const col=typeColor[log.type]||"#94A3B8";
          const label=typeLabel[log.type]||log.type?.toUpperCase()||"LOG";
          const time=new Date(log.created_at).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
          const date=new Date(log.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
          return(
            <div key={i} style={{display:"flex",gap:0,padding:"4px 16px",
              borderBottom:"1px solid rgba(255,255,255,0.03)",
              background:i%2===0?"transparent":"rgba(255,255,255,0.01)",
              alignItems:"flex-start"}}>
              {/* Time */}
              <span style={{color:"#374151",fontSize:11,minWidth:90,flexShrink:0,paddingTop:1}}>
                {date} {time}
              </span>
              {/* Panel badge */}
              <span style={{
                background:log.panel==="user"?"rgba(59,130,246,0.15)":"rgba(232,160,32,0.15)",
                color:log.panel==="user"?"#60A5FA":A.gold,
                fontSize:9,fontWeight:800,padding:"2px 6px",borderRadius:4,
                marginRight:8,flexShrink:0,marginTop:2,letterSpacing:.5}}>
                {log.panel?.toUpperCase()}
              </span>
              {/* Type badge */}
              <span style={{background:`${col}18`,color:col,
                fontSize:9,fontWeight:800,padding:"2px 6px",borderRadius:4,
                marginRight:8,flexShrink:0,marginTop:2,letterSpacing:.5,minWidth:58,textAlign:"center"}}>
                {label}
              </span>
              {/* Message */}
              <span style={{color:col,flex:1,lineHeight:1.5,wordBreak:"break-all",
                fontSize:11.5}}>
                {log.message}
                {log.source&&<span style={{color:"#374151",fontSize:10,marginLeft:8}}>← {log.source}</span>}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef}/>
      </div>
    </div>
  );
}

/* ─── ROOT ─────────────────────────────────────────────────── */
export default function AdminApp(){
  const[admin,setAdmin]=useState(null);
  useEffect(()=>{setupAdminLogger();logAdminErr("info","Admin Panel started","app_init");},[]);
  const[tab,setTab]=useState("dashboard");
  const[stats,setStats]=useState({users:0,activeToday:0,pendingWd:0,totalCoins:0,pendingKyc:0,fraud:0,totalWithdrawn:0,banned:0,recentWd:[]});
  const[statsLoading,setStatsLoading]=useState(false);
  const[counts,setCounts]=useState({pendingWd:0,pendingKyc:0,fraud:0});

  const updateCount=(key,val)=>setCounts(c=>({...c,[key]:val}));

  useEffect(()=>{
    if(admin&&tab==="dashboard")loadStats();
  },[admin,tab]);

  const loadStats=async()=>{
    setStatsLoading(true);
    const[uc,wds,txns,fraud,kyc,banned]=await Promise.all([
      sb.countGet("users"),
      sb.get("withdrawals","select=*,users(full_name,phone)&order=created_at.desc&limit=20"),
      sb.get("transactions","select=coins&type=in.(survey,ad_view,task,referral,daily_bonus)"),
      sb.countGet("fraud_logs","reviewed=eq.false"),
      sb.countGet("kyc_verifications","status=eq.submitted"),
      sb.countGet("users","is_banned=eq.true"),
    ]);
    const today=new Date().toISOString().slice(0,10);
    const{count:active}=await sb.countGet("users",`last_login_at=gte.${today}`);
    const totalCoins=(txns.data||[]).reduce((a,b)=>a+(b.coins>0?b.coins:0),0);
    const completed=wds.data?.filter(w=>w.status==="completed")||[];
    const totalWithdrawn=completed.reduce((a,b)=>a+(parseFloat(b.amount_pkr)||0),0);
    const pendingWd=wds.data?.filter(w=>w.status==="pending")?.length||0;
    setStats({users:uc.count||0,activeToday:active||0,pendingWd,totalCoins,pendingKyc:kyc.count||0,
      fraud:fraud.count||0,totalWithdrawn,banned:banned.count||0,recentWd:wds.data||[]});
    setCounts({pendingWd,pendingKyc:kyc.count||0,fraud:fraud.count||0});
    setStatsLoading(false);
  };

  if(!admin) return <LoginScreen onLogin={setAdmin}/>;

  return <div style={{display:"flex",minHeight:"100vh",background:A.bg,fontFamily:"'Outfit',system-ui,sans-serif"}}>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap');
      *{box-sizing:border-box;margin:0;padding:0;}
      ::-webkit-scrollbar{width:4px;}
      ::-webkit-scrollbar-track{background:transparent;}
      ::-webkit-scrollbar-thumb{background:${A.s3};border-radius:2px;}
      @keyframes spin{to{transform:rotate(360deg);}}
    `}</style>
    <Sidebar active={tab} setActive={setTab} admin={admin} onLogout={()=>setAdmin(null)} counts={counts}/>
    <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0}}>
      {tab==="dashboard"&&<Dashboard stats={stats} loading={statsLoading}/>}
      {tab==="users"&&<UsersTab/>}
      {tab==="withdrawals"&&<WithdrawalsTab onCountChange={updateCount}/>}
      {tab==="kyc"&&<KYCTab onCountChange={updateCount}/>}
      {tab==="fraud"&&<FraudTab onCountChange={updateCount}/>}
      {tab==="settings"&&<SettingsTab/>}
      {tab==="console"&&<ConsoleTab/>}
    </div>
  </div>;
}
