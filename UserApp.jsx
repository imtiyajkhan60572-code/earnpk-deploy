import { useState, useEffect, useRef } from "react";

/* ─── SUPABASE CLIENT ──────────────────────────────────────── */
const SB_URL = "https://fdqrfjurwzaqbcoqrdnk.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkcXJmanVyd3phcWJjb3FyZG5rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MzIzMjgsImV4cCI6MjA5NjMwODMyOH0.EtT-TAMG2J7uBkdTszxlWdFQpLxMHdJ4-rEGLGKax-4";
const HDR = { "apikey":SB_KEY,"Authorization":`Bearer ${SB_KEY}`,"Content-Type":"application/json","Prefer":"return=representation" };

const sb = {
  async get(table,q=""){
    try{ const r=await fetch(`${SB_URL}/rest/v1/${table}${q?"?"+q:""}`,{headers:HDR});
    const d=await r.json(); return r.ok?{data:d,error:null}:{data:null,error:d}; }
    catch(e){return{data:null,error:e.message};}
  },
  async post(table,body){
    try{ const r=await fetch(`${SB_URL}/rest/v1/${table}`,{method:"POST",headers:HDR,body:JSON.stringify(body)});
    const d=await r.json(); return r.ok?{data:Array.isArray(d)?d:[d],error:null}:{data:null,error:d}; }
    catch(e){return{data:null,error:e.message};}
  },
  async patch(table,q,body){
    try{ const r=await fetch(`${SB_URL}/rest/v1/${table}?${q}`,{method:"PATCH",headers:{...HDR,"Prefer":"return=representation"},body:JSON.stringify(body)});
    const d=await r.json(); return r.ok?{data:d,error:null}:{data:null,error:d}; }
    catch(e){return{data:null,error:e.message};}
  },
  async rpc(fn,params){
    try{ const r=await fetch(`${SB_URL}/rest/v1/rpc/${fn}`,{method:"POST",headers:HDR,body:JSON.stringify(params)});
    const d=await r.json(); return r.ok?{data:d,error:null}:{data:null,error:d}; }
    catch(e){return{data:null,error:e.message};}
  }
};

// Browser device fingerprint
const DEVICE_ID=(()=>{
  const s=[navigator.userAgent,screen.width+"x"+screen.height,
    Intl.DateTimeFormat().resolvedOptions().timeZone,navigator.language].join("|");
  let h=0; for(let i=0;i<s.length;i++){h=Math.imul(31,h)+s.charCodeAt(i)|0;}
  return"dev_"+Math.abs(h).toString(36);
})();

/* ─── ERROR LOGGER ─────────────────────────────────────────── */
// Logs all errors to Supabase error_logs table
// Admin Console tab reads from this table in real-time

let _currentUserId = null; // updated on login

const logErr = async (type, message, source="", userId=null) => {
  try {
    const msg = typeof message === "object"
      ? JSON.stringify(message).slice(0,1000)
      : String(message).slice(0,1000);
    if(msg.includes("error_logs")) return; // prevent infinite loop
    await fetch(`${SB_URL}/rest/v1/error_logs`, {
      method:"POST", headers:HDR,
      body: JSON.stringify({
        panel:"user", type,
        message: msg,
        source: String(source).slice(0,200),
        device_id: DEVICE_ID,
        user_id: userId || _currentUserId || null,
      })
    });
  } catch(_){/* silent */}
};

const setupLogger = () => {
  // Catch all JS errors
  window.onerror = (msg, src, line, col) => {
    logErr("js_error", msg, `${src}:${line}:${col}`);
    return false;
  };
  // Catch unhandled promise rejections
  window.onunhandledrejection = (e) => {
    logErr("promise_error", String(e.reason), "promise");
  };
  // Override console.error
  const oE = console.error;
  console.error = (...a) => {
    oE(...a);
    logErr("console_error", a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" "), "console");
  };
  // Override console.warn
  const oW = console.warn;
  console.warn = (...a) => {
    oW(...a);
    logErr("console_warn", a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" "), "console");
  };
  // Log app start
  logErr("info", `User App started | Device: ${DEVICE_ID}`, "app_init");
};

/* ─── TOKENS ───────────────────────────────────────────────── */
const C={
  bg:"#07101F",s1:"#0D1B2E",s2:"#132338",s3:"#192D45",
  gold:"#E8A020",goldD:"rgba(232,160,32,0.13)",goldB:"rgba(232,160,32,0.28)",
  green:"#0ABF82",greenD:"rgba(10,191,130,0.13)",
  red:"#E84040",redD:"rgba(232,64,64,0.13)",
  sky:"#35A8E0",skyD:"rgba(53,168,224,0.13)",
  t1:"#E8EFF8",t2:"#7A93AD",t3:"#3A5068",bd:"rgba(255,255,255,0.07)",
};

/* ─── ICONS ────────────────────────────────────────────────── */
const Ic={
  home:(a)=><svg width="21" height="21" viewBox="0 0 24 24" fill={a?C.gold:C.t3}><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>,
  earn:(a)=><svg width="21" height="21" viewBox="0 0 24 24" fill={a?C.gold:C.t3}><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>,
  wallet:(a)=><svg width="21" height="21" viewBox="0 0 24 24" fill={a?C.gold:C.t3}><path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>,
  account:(a)=><svg width="21" height="21" viewBox="0 0 24 24" fill={a?C.gold:C.t3}><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>,
  back:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t1}><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>,
  chevron:()=><svg width="15" height="15" viewBox="0 0 24 24" fill={C.t3}><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>,
  check:()=><svg width="13" height="13" viewBox="0 0 24 24" fill="#fff"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>,
  bell:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>,
  shield:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>,
  people:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>,
  doc:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>,
  help:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>,
  info:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.t2}><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>,
  logout:()=><svg width="19" height="19" viewBox="0 0 24 24" fill={C.red}><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>,
};

/* ─── LEGAL (INDIA) ────────────────────────────────────────── */
const LEGAL={
  terms:`TERMS OF SERVICE — EARNPK\nLast updated: June 2025\n\n1. ACCEPTANCE\nBy registering on EarnPK, you confirm that you have read, understood, and agree to be bound by these Terms. If you do not agree, do not use the application.\n\n2. ELIGIBILITY\nYou must be at least 18 years of age and a resident of India to use EarnPK.\n\n3. ONE ACCOUNT POLICY\nOne account per person and per device is strictly enforced. Creating multiple accounts results in permanent ban and forfeiture of all coins.\n\n4. EARNING COINS\nCoins are earned through legitimate survey participation, watching advertisements, and completing tasks. Coins have no cash value outside the EarnPK withdrawal system.\n\n5. WITHDRAWALS\n- Minimum 1,000 coins required\n- Via UPI, PhonePe, or Paytm only\n- Aadhaar-based KYC required before first withdrawal\n- Processing: 1–3 business days\n- EarnPK may reject suspected fraudulent requests\n\n6. PROHIBITED ACTIVITIES\n(a) VPN or IP-masking tools\n(b) Emulators or automation bots\n(c) Multiple account creation\n(d) Fraudulent survey or ad completion\n(e) Sharing account credentials\n\n7. TERMINATION\nEarnPK reserves the right to suspend or permanently ban any account at its sole discretion without prior notice.\n\n8. DISCLAIMER\nThe app is provided "as is." Coin rates, survey availability, and features may change without notice.\n\n9. LIMITATION OF LIABILITY\nEarnPK is not liable for indirect, incidental, or consequential damages.\n\n10. GOVERNING LAW\nThese Terms are governed by the laws of India. Disputes are subject to the jurisdiction of courts in India.\n\n11. CONTACT\nlegal@earnpk.in`,
  privacy:`PRIVACY POLICY — EARNPK\nLast updated: June 2025\n\n1. INTRODUCTION\nEarnPK is committed to protecting your personal information. This policy explains what data we collect, how we use it, and your rights.\n\n2. DATA WE COLLECT\n(a) Account: Full name, phone number\n(b) Device: Device ID, model, OS version, app version\n(c) Network: IP address, approximate location\n(d) Usage: Surveys completed, ads watched, coins earned, login times\n(e) KYC: Aadhaar number, verification photos (secured storage)\n(f) Financial: UPI ID / mobile number for withdrawals\n\n3. HOW WE USE YOUR DATA\n- Provide and improve the EarnPK service\n- Process coin withdrawals\n- Detect and prevent fraud\n- Send service notifications\n- Comply with legal obligations under Indian law\n\n4. THIRD-PARTY SERVICES\n- Survey Providers: CPX Research, Pollfish, BitLabs\n- Ad Networks: Google AdMob\n- Payment Processors: PhonePe, Paytm, UPI\nWe do not sell your personal data.\n\n5. DATA RETENTION\nData is retained while your account is active. After deletion, data is removed within 30 days.\n\n6. SECURITY\nWe use TLS encryption in transit and AES-256 at rest.\n\n7. YOUR RIGHTS\nYou may request access, correction, or deletion of your data at: privacy@earnpk.in\n\n8. CHILDREN\nEarnPK is not intended for users under 18.\n\n9. CONTACT\nprivacy@earnpk.in`,
  faq:[
    {q:"How do I earn coins?",a:"Complete surveys (50–300 coins), watch short video ads (15 coins each), complete app tasks, claim daily login bonus, and refer friends. Go to the Earn tab for all opportunities."},
    {q:"What is the minimum withdrawal amount?",a:"You need at least 1,000 coins to request a withdrawal. At ₹0.20 per coin, that equals ₹200 per request."},
    {q:"How long does withdrawal take?",a:"Withdrawals are reviewed by our team and typically processed within 1–3 business days. You'll receive an in-app notification once payment is sent."},
    {q:"What payment methods are supported?",a:"We support UPI, PhonePe, and Paytm. Ensure your UPI ID or registered mobile number is correct — we cannot reverse completed transfers."},
    {q:"Can I create multiple accounts?",a:"No. One account per person and per device. Multiple accounts result in a permanent ban and forfeiture of all earned coins."},
    {q:"What is KYC and why is it required?",a:"KYC (Know Your Customer) is mandatory before your first withdrawal. You'll need to provide your Aadhaar number and a selfie. This is required by our payment partners."},
    {q:"A survey didn't credit my coins. What do I do?",a:"If coins aren't credited within 15 minutes of survey completion, email support@earnpk.in with your User ID and the approximate time."},
    {q:"Can I use a VPN?",a:"No. VPN use is strictly prohibited and our system detects it automatically. Accounts using VPNs may be suspended."},
    {q:"How does referral work?",a:"Share your code with friends. When they register and verify their phone using your code, you get 50 coins and they get 25 welcome coins — instantly."},
    {q:"My account was banned. What can I do?",a:"Email appeals@earnpk.in within 14 days with your registered phone number and explanation. Note that confirmed violations are generally not reversible."},
  ],
  about:`EarnPK is an India-based mobile rewards platform enabling users to earn real money through market research surveys, advertisements, and digital tasks.\n\nOur Mission\nTo provide every Indian with a legitimate, accessible way to earn supplementary income from their smartphone.\n\nHow It Works\nBrands and research companies pay us to gather consumer data and serve ads. We share that revenue with users as coins, redeemable via UPI, PhonePe, or Paytm.\n\nOur Commitment\n— 100% legitimate income source\n— Transparent coin-to-cash conversion\n— Fast, reliable withdrawal processing\n— Strict data privacy and security\n\nContact\nsupport@earnpk.in\n\nApp Version: 1.0.0`,
};

const MOCK_SURVEYS=[
  {id:"sv_001",title:"Consumer Shopping Habits",coins:120,mins:"5 min",diff:"Easy",done:false,by:"CPX Research"},
  {id:"sv_002",title:"Mobile App Usage Patterns",coins:80,mins:"3 min",diff:"Easy",done:false,by:"Pollfish"},
  {id:"sv_003",title:"Food & Beverage Preferences",coins:200,mins:"10 min",diff:"Medium",done:false,by:"BitLabs"},
  {id:"sv_004",title:"Domestic Travel Trends 2025",coins:150,mins:"7 min",diff:"Medium",done:false,by:"CPX Research"},
  {id:"sv_005",title:"Consumer Electronics Study",coins:300,mins:"15 min",diff:"Hard",done:false,by:"Pollfish"},
];

/* ─── SHARED UI ────────────────────────────────────────────── */
function Toast({msg,color,onDone}){
  useEffect(()=>{const t=setTimeout(onDone,2800);return()=>clearTimeout(t);},[]);
  return <div style={{position:"fixed",top:64,left:"50%",transform:"translateX(-50%)",
    background:color,color:"#fff",fontWeight:700,padding:"9px 22px",borderRadius:24,
    fontSize:13,zIndex:9999,boxShadow:`0 4px 20px ${color}55`,whiteSpace:"nowrap",
    animation:"toastIn .22s ease"}}>{msg}</div>;
}
function Spin(){return <div style={{width:20,height:20,border:`2px solid ${C.t3}`,
  borderTopColor:C.gold,borderRadius:"50%",animation:"spin .7s linear infinite",margin:"0 auto"}}/>;}
function StatusBar(){
  const[t,setT]=useState("");
  useEffect(()=>{const f=()=>setT(new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",hour12:false}));
    f();const i=setInterval(f,15000);return()=>clearInterval(i);},[]);
  return <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
    padding:"8px 22px 4px",fontSize:12,fontWeight:600,color:C.t1,letterSpacing:.3}}>
    <span>{t}</span>
    <div style={{display:"flex",gap:5,alignItems:"center",fontSize:11}}><span style={{letterSpacing:-1}}>▐▐▐</span><span style={{fontSize:14}}>🔋</span></div>
  </div>;
}
function TopBar({title,onBack,right}){
  return <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",
    padding:"10px 16px",borderBottom:`1px solid ${C.bd}`}}>
    {onBack?<button onClick={onBack} style={{background:C.s2,border:"none",cursor:"pointer",
      width:34,height:34,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center"}}>{Ic.back()}</button>:<div style={{width:34}}/>}
    <span style={{color:C.t1,fontWeight:700,fontSize:16}}>{title}</span>
    {right||<div style={{width:34}}/>}
  </div>;
}
function BottomNav({tab,setTab,badge}){
  const tabs=[{id:"home",label:"Home",ic:Ic.home},{id:"earn",label:"Earn",ic:Ic.earn},
    {id:"wallet",label:"Wallet",ic:Ic.wallet},{id:"account",label:"Account",ic:Ic.account}];
  return <div style={{display:"flex",background:C.s1,borderTop:`1px solid ${C.bd}`,
    padding:"10px 0 18px",position:"sticky",bottom:0,zIndex:50}}>
    {tabs.map(tb=>(
      <button key={tb.id} onClick={()=>setTab(tb.id)} style={{flex:1,background:"none",border:"none",
        cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
        <div style={{position:"relative"}}>
          {tb.ic(tab===tb.id)}
          {tb.id==="account"&&badge>0&&<span style={{position:"absolute",top:-3,right:-5,background:C.red,
            color:"#fff",fontSize:8,fontWeight:800,width:15,height:15,borderRadius:"50%",
            display:"flex",alignItems:"center",justifyContent:"center"}}>{badge}</span>}
        </div>
        <span style={{fontSize:10,fontWeight:600,color:tab===tb.id?C.gold:C.t3}}>{tb.label}</span>
        {tab===tb.id&&<div style={{width:3,height:3,borderRadius:"50%",background:C.gold,marginTop:-2}}/>}
      </button>
    ))}
  </div>;
}
function Btn({children,onClick,variant="primary",disabled,full=true,style={}}){
  const styles={primary:{background:disabled?"#1A2D40":`linear-gradient(90deg,#C87A10,${C.gold})`,
    color:disabled?C.t3:"#0B1626",borderRadius:12,padding:"14px 0",width:full?"100%":"auto",
    fontSize:15,fontWeight:700,border:"none",cursor:disabled?"not-allowed":"pointer"},
    ghost:{background:C.s2,color:C.t1,border:`1px solid ${C.bd}`,borderRadius:10,padding:"12px 18px",
    fontSize:13,fontWeight:600,border:"none",cursor:"pointer"},
    danger:{background:C.redD,color:C.red,border:`1px solid ${C.red}33`,borderRadius:10,padding:"11px 0",width:"100%",fontSize:14,fontWeight:700,cursor:"pointer",border:"none"}};
  return <button onClick={disabled?undefined:onClick} style={{...styles[variant],...style,fontFamily:"inherit"}}>{children}</button>;
}
function Field({label,value,onChange,placeholder,type="text",prefix}){
  return <div style={{marginBottom:14}}>
    {label&&<p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 6px",textTransform:"uppercase"}}>{label}</p>}
    <div style={{position:"relative"}}>
      {prefix&&<span style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",color:C.t2,fontSize:14}}>{prefix}</span>}
      <input value={value} onChange={onChange} type={type} placeholder={placeholder}
        style={{width:"100%",background:C.s3,border:`1px solid ${C.bd}`,borderRadius:10,
          padding:prefix?"12px 12px 12px 40px":"12px 13px",color:C.t1,fontSize:14,
          fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
    </div>
  </div>;
}
function LegalSheet({title,children,onClose}){
  return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",zIndex:800,
    display:"flex",alignItems:"flex-end"}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{width:"100%",background:C.s1,borderRadius:"20px 20px 0 0",maxHeight:"78%",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        padding:"16px 18px",borderBottom:`1px solid ${C.bd}`,flexShrink:0}}>
        <span style={{color:C.t1,fontWeight:700,fontSize:15}}>{title}</span>
        <button onClick={onClose} style={{background:C.s3,border:"none",cursor:"pointer",
          color:C.t2,borderRadius:8,padding:"5px 11px",fontSize:12,fontWeight:600,fontFamily:"inherit"}}>Close</button>
      </div>
      <div style={{overflowY:"auto",padding:"14px 18px 32px",flex:1,color:C.t2,fontSize:13,lineHeight:1.8}}>{children}</div>
    </div>
  </div>;
}

/* ─── SPLASH ───────────────────────────────────────────────── */
function SplashScreen({onDone}){
  const[v,setV]=useState(0);
  useEffect(()=>{setTimeout(()=>setV(1),120);setTimeout(onDone,2300);},[]);
  return <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
    background:`radial-gradient(ellipse at 50% 38%, #142038 0%, ${C.bg} 68%)`}}>
    <div style={{textAlign:"center",opacity:v,transform:`translateY(${v?0:16}px)`,transition:"all .55s cubic-bezier(.22,1,.36,1)"}}>
      <div style={{width:88,height:88,borderRadius:22,background:`linear-gradient(135deg,#B8700A,${C.gold})`,
        margin:"0 auto 20px",display:"flex",alignItems:"center",justifyContent:"center",
        boxShadow:`0 16px 48px rgba(232,160,32,.28)`}}>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="#0B1626"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>
      </div>
      <h1 style={{fontSize:38,fontWeight:800,color:C.t1,margin:0,letterSpacing:-1}}>Earn<span style={{color:C.gold}}>PK</span></h1>
      <p style={{color:C.t2,fontSize:13,marginTop:6,letterSpacing:2,fontWeight:500}}>EARN · WITHDRAW · REPEAT</p>
    </div>
  </div>;
}

/* ─── ONBOARDING ───────────────────────────────────────────── */
const SLIDES=[
  {icon:"📋",color:C.sky,title:"Complete Surveys",body:"Answer quick surveys from top brands and get paid in coins. Each survey takes 3–15 minutes."},
  {icon:"🎬",color:C.gold,title:"Watch Ads, Earn Coins",body:"Watch short video ads and receive coins instantly. No hidden tasks, no waiting."},
  {icon:"💳",color:C.green,title:"Withdraw via UPI",body:"Convert coins to ₹ and receive payment directly to your UPI, PhonePe, or Paytm account."},
];
function OnboardingScreen({onDone}){
  const[i,setI]=useState(0); const sl=SLIDES[i];
  return <div style={{flex:1,display:"flex",flexDirection:"column",padding:"40px 24px 28px"}}>
    <div style={{display:"flex",justifyContent:"flex-end"}}>
      <button onClick={onDone} style={{background:"none",border:"none",cursor:"pointer",color:C.t2,fontSize:13,fontWeight:600}}>Skip</button>
    </div>
    <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center"}}>
      <div style={{width:120,height:120,borderRadius:32,background:`${sl.color}14`,border:`1.5px solid ${sl.color}30`,
        margin:"0 auto 32px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:52}}>{sl.icon}</div>
      <h2 style={{color:C.t1,fontSize:24,fontWeight:800,margin:"0 0 12px",letterSpacing:-.3}}>{sl.title}</h2>
      <p style={{color:C.t2,fontSize:14,lineHeight:1.75,maxWidth:270}}>{sl.body}</p>
    </div>
    <div style={{display:"flex",gap:7,justifyContent:"center",marginBottom:22}}>
      {SLIDES.map((_,j)=><div key={j} onClick={()=>setI(j)} style={{height:6,borderRadius:3,cursor:"pointer",
        width:j===i?22:6,background:j===i?C.gold:C.s3,transition:"all .25s"}}/>)}
    </div>
    <Btn onClick={()=>i<SLIDES.length-1?setI(i+1):onDone()}>{i===SLIDES.length-1?"Create Account →":"Next"}</Btn>
  </div>;
}

/* ─── REGISTER ─────────────────────────────────────────────── */
function RegisterScreen({onNext}){
  const[name,setName]=useState(""); const[phone,setPhone]=useState("");
  const[agreed,setAgreed]=useState(false); const[err,setErr]=useState("");
  const[sheet,setSheet]=useState(null); const[mode,setMode]=useState("register");
  const[loading,setLoading]=useState(false);

  const submit=async()=>{
    if(mode==="register"&&name.trim().length<2){setErr("Please enter your full name.");return;}
    if(phone.replace(/\D/g,"").length<10){setErr("Please enter a valid 10-digit phone number.");return;}
    if(!agreed){setErr("You must accept the Terms of Service to continue.");return;}
    setErr(""); setLoading(true);
    const cleanPhone=phone.replace(/\D/g,"");

    if(mode==="register"){
      // Check device uniqueness
      const{data:dev}=await sb.get("users",`device_id=eq.${DEVICE_ID}&select=id`);
      if(dev&&dev.length>0){setErr("An account already exists on this device.");setLoading(false);return;}
      // Check phone uniqueness
      const{data:ph}=await sb.get("users",`phone=eq.${cleanPhone}&select=id`);
      if(ph&&ph.length>0){setErr("This phone number is already registered. Please log in.");setLoading(false);return;}
      // Create user
      const{data:user,error}=await sb.post("users",{
        phone:cleanPhone, full_name:name.trim(),
        device_id:DEVICE_ID, coins_balance:0,
        terms_accepted:true, terms_accepted_at:new Date().toISOString(),
        kyc_status:"pending", level:"Bronze",
      });
      if(error||!user){
        // Show actual DB error for debugging
        const msg = error
          ? (error.message||error.details||error.hint||error.code
             ? `Error: ${error.message||error.details||error.hint||error.code}`
             : typeof error==="object" ? JSON.stringify(error).slice(0,120) : String(error))
          : "Registration failed. Please try again.";
        setErr(msg);
        setLoading(false); return;
      }
      // Send welcome notification
      await sb.post("notifications",{
        user_id:user[0].id,
        title:"Welcome to EarnPK! 🎉",
        body:"Your account is active. Start earning coins today.",
        type:"info"
      });
      setLoading(false);
      onNext({name:name.trim(),phone:cleanPhone,userId:user[0].id,isNew:true});
    } else {
      // Login
      const{data:user}=await sb.get("users",`phone=eq.${cleanPhone}&select=*`);
      if(!user||user.length===0){setErr("Phone number not found. Please register.");setLoading(false);return;}
      if(user[0].is_banned){setErr("This account has been suspended. Contact support.");setLoading(false);return;}
      setLoading(false);
      onNext({name:user[0].full_name,phone:cleanPhone,userId:user[0].id,isNew:false});
    }
  };

  return <div style={{flex:1,overflowY:"auto",padding:"28px 20px 24px"}}>
    {sheet&&<LegalSheet title={sheet==="terms"?"Terms of Service":"Privacy Policy"} onClose={()=>setSheet(null)}>
      <pre style={{whiteSpace:"pre-wrap",fontFamily:"inherit"}}>{LEGAL[sheet]}</pre>
    </LegalSheet>}
    <div style={{textAlign:"center",marginBottom:26}}>
      <div style={{width:56,height:56,borderRadius:16,background:`linear-gradient(135deg,#B8700A,${C.gold})`,
        margin:"0 auto 14px",display:"flex",alignItems:"center",justifyContent:"center"}}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#0B1626"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>
      </div>
      <h2 style={{color:C.t1,fontSize:22,fontWeight:800,margin:0}}>{mode==="register"?"Create Account":"Welcome Back"}</h2>
      <p style={{color:C.t2,fontSize:13,marginTop:4}}>India's trusted coin rewards app</p>
    </div>
    <div style={{display:"flex",background:C.s2,borderRadius:10,padding:3,marginBottom:22}}>
      {["register","login"].map(m=><button key={m} onClick={()=>setMode(m)} style={{flex:1,padding:"9px 0",
        border:"none",cursor:"pointer",borderRadius:8,background:mode===m?C.s3:"transparent",
        color:mode===m?C.gold:C.t2,fontWeight:600,fontSize:13,fontFamily:"inherit"}}>{m==="register"?"Register":"Log In"}</button>)}
    </div>
    {mode==="register"&&<Field label="Full Name" value={name} onChange={e=>setName(e.target.value)} placeholder="Rahul Sharma"/>}
    <Field label="Phone Number" value={phone} onChange={e=>setPhone(e.target.value)} type="tel" placeholder="98XXXXXXXX" prefix="+91"/>
    <div style={{display:"flex",alignItems:"flex-start",gap:10,margin:"4px 0 16px",cursor:"pointer"}} onClick={()=>setAgreed(!agreed)}>
      <div style={{width:18,height:18,borderRadius:5,border:`1.5px solid ${agreed?C.gold:C.t3}`,
        background:agreed?C.gold:C.s3,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1,transition:"all .15s"}}>
        {agreed&&Ic.check()}
      </div>
      <p style={{color:C.t2,fontSize:13,margin:0,lineHeight:1.6}}>
        I agree to EarnPK's{" "}
        <span onClick={e=>{e.stopPropagation();setSheet("terms")}} style={{color:C.gold,textDecoration:"underline",cursor:"pointer"}}>Terms of Service</span>{" "}and{" "}
        <span onClick={e=>{e.stopPropagation();setSheet("privacy")}} style={{color:C.gold,textDecoration:"underline",cursor:"pointer"}}>Privacy Policy</span>. I confirm I am 18+ and an India resident.
      </p>
    </div>
    {err&&<p style={{color:C.red,fontSize:12,margin:"0 0 10px",fontWeight:500}}>⚠ {err}</p>}
    <Btn onClick={submit} disabled={loading}>{loading?<Spin/>:(mode==="register"?"Send OTP →":"Log In →")}</Btn>
    <div style={{background:C.s2,border:`1px solid ${C.bd}`,borderRadius:10,padding:"11px 14px",marginTop:18,display:"flex",gap:8}}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill={C.t3} style={{marginTop:1,flexShrink:0}}><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
      <p style={{color:C.t3,fontSize:11,margin:0,lineHeight:1.6}}>One account per device. Your device is uniquely registered to prevent duplicate accounts.</p>
    </div>
  </div>;
}

/* ─── OTP ──────────────────────────────────────────────────── */
function OTPScreen({phone,onVerify}){
  const[otp,setOtp]=useState(["","","","","",""]);
  const[cd,setCd]=useState(30); const[err,setErr]=useState("");
  const refs=useRef([]);
  useEffect(()=>{if(cd>0){const t=setTimeout(()=>setCd(c=>c-1),1000);return()=>clearTimeout(t);}},[cd]);
  const handle=(v,i)=>{if(!/^[0-9]?$/.test(v))return;const n=[...otp];n[i]=v;setOtp(n);
    if(v&&i<5)refs.current[i+1]?.focus();if(!v&&i>0)refs.current[i-1]?.focus();};
  const verify=()=>{
    const code=otp.join("");
    if(code.length<6){setErr("Enter the 6-digit code.");return;}
    if(code!=="123456"){setErr("Invalid code. Use 123456 (demo).");return;}
    onVerify();
  };
  return <div style={{flex:1,display:"flex",flexDirection:"column",padding:"36px 22px"}}>
    <div style={{textAlign:"center",marginBottom:36}}>
      <div style={{fontSize:48,marginBottom:12}}>📱</div>
      <h2 style={{color:C.t1,fontSize:22,fontWeight:800,margin:"0 0 8px"}}>Verify Your Number</h2>
      <p style={{color:C.t2,fontSize:13}}>Enter the 6-digit code sent to +91 {phone}</p>
    </div>
    <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:8}}>
      {otp.map((d,i)=><input key={i} ref={el=>refs.current[i]=el} maxLength={1} value={d}
        onChange={e=>handle(e.target.value,i)}
        style={{width:44,height:54,textAlign:"center",fontSize:20,fontWeight:700,
          background:d?C.goldD:C.s3,border:`1.5px solid ${d?C.gold:C.bd}`,
          borderRadius:10,color:C.gold,outline:"none",fontFamily:"inherit"}}/>)}
    </div>
    {err&&<p style={{color:C.red,fontSize:12,textAlign:"center",margin:"6px 0"}}>{err}</p>}
    <p style={{color:C.t2,fontSize:12,textAlign:"center",margin:"12px 0 24px"}}>
      {cd>0?`Resend in ${cd}s`:<span onClick={()=>setCd(30)} style={{color:C.gold,cursor:"pointer",fontWeight:600}}>Resend OTP</span>}
    </p>
    <Btn onClick={verify}>Verify & Continue</Btn>
    <p style={{color:C.t3,fontSize:11,textAlign:"center",marginTop:14}}>Demo OTP: 123456</p>
  </div>;
}

/* ─── HOME ─────────────────────────────────────────────────── */
function HomeScreen({profile,transactions,setTab,onRefresh}){
  const coins=profile?.coins_balance??0;
  const pct=Math.min((coins/1000)*100,100);
  const streak=profile?.streak_days??0;
  return <div style={{flex:1,overflowY:"auto",padding:"0 16px 24px"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 0 12px"}}>
      <div>
        <p style={{color:C.t2,fontSize:11,fontWeight:600,margin:0,letterSpacing:1}}>GOOD DAY</p>
        <h2 style={{color:C.t1,fontSize:20,fontWeight:800,margin:0}}>{profile?.full_name||"User"}</h2>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6,background:C.s2,
        border:`1px solid ${C.goldB}`,borderRadius:20,padding:"5px 13px"}}>
        <span style={{fontSize:13}}>🪙</span>
        <span style={{color:C.gold,fontWeight:700,fontSize:14}}>{coins.toLocaleString()}</span>
      </div>
    </div>

    {/* Balance Card */}
    <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:16,padding:20,marginBottom:12,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,right:0,width:140,height:140,borderRadius:"50%",background:`radial-gradient(circle,rgba(232,160,32,.07) 0%,transparent 70%)`}}/>
      <p style={{color:C.t2,fontSize:11,fontWeight:600,margin:"0 0 4px",letterSpacing:1}}>TOTAL BALANCE</p>
      <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:2}}>
        <span style={{fontSize:40,fontWeight:800,color:C.gold,lineHeight:1,letterSpacing:-1}}>{coins.toLocaleString()}</span>
        <span style={{color:C.t2,fontSize:15}}>coins</span>
      </div>
      <p style={{color:C.green,fontSize:13,fontWeight:600,margin:"0 0 16px"}}>≈ ₹{(coins*0.2).toFixed(0)}</p>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{color:C.t2,fontSize:11,fontWeight:600}}>WITHDRAWAL PROGRESS</span>
        <span style={{color:coins>=1000?C.green:C.gold,fontSize:11,fontWeight:600}}>
          {coins>=1000?"Ready to withdraw":coins+" / 1,000"}
        </span>
      </div>
      <div style={{background:C.s3,borderRadius:8,height:7,overflow:"hidden"}}>
        <div style={{height:"100%",borderRadius:8,width:`${pct}%`,background:`linear-gradient(90deg,#B8700A,${C.gold})`,transition:"width .7s ease"}}/>
      </div>
      {coins>=1000&&<button onClick={()=>setTab("wallet")} style={{marginTop:14,width:"100%",
        background:`linear-gradient(90deg,#B8700A,${C.gold})`,color:"#0B1626",border:"none",
        borderRadius:10,padding:"11px 0",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
        Withdraw Now
      </button>}
    </div>

    {/* Stats */}
    <div style={{display:"flex",gap:8,marginBottom:12}}>
      {[{l:"Earned",v:(profile?.total_coins_earned||0).toLocaleString(),u:"coins"},
        {l:"Streak",v:streak,u:"days"},
        {l:"Level",v:profile?.level||"Bronze",u:"rank"}].map(s=>(
        <div key={s.l} style={{flex:1,background:C.s1,border:`1px solid ${C.bd}`,borderRadius:12,padding:"12px 8px",textAlign:"center"}}>
          <p style={{color:C.gold,fontSize:s.l==="Level"?13:18,fontWeight:800,margin:0}}>{s.v}</p>
          <p style={{color:C.t3,fontSize:9,fontWeight:600,margin:"2px 0 0",letterSpacing:.5}}>{s.u.toUpperCase()}</p>
          <p style={{color:C.t2,fontSize:10,margin:"2px 0 0"}}>{s.l}</p>
        </div>
      ))}
    </div>

    {/* Streak Banner */}
    <div style={{background:C.s1,border:`1px solid ${C.goldB}`,borderRadius:12,
      padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer",marginBottom:14}}
      onClick={onRefresh}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontSize:22}}>🔥</span>
        <div>
          <p style={{margin:0,color:C.t1,fontWeight:600,fontSize:14}}>{streak}-Day Streak</p>
          <p style={{margin:0,color:C.t2,fontSize:11}}>Tap to claim daily bonus</p>
        </div>
      </div>
      <span style={{background:C.goldD,border:`1px solid ${C.goldB}`,color:C.gold,fontWeight:700,fontSize:12,padding:"5px 12px",borderRadius:16}}>+5 coins</span>
    </div>

    {/* Quick Earn */}
    <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 10px"}}>QUICK EARN</p>
    <div style={{display:"flex",gap:8,marginBottom:16}}>
      {[{l:"Surveys",s:"Up to 300 coins",icon:"📋"},{l:"Watch Ads",s:"15 coins each",icon:"🎬"},{l:"Tasks",s:"Up to 200 coins",icon:"✔"}].map(a=>(
        <div key={a.l} onClick={()=>setTab("earn")} style={{flex:1,background:C.s1,border:`1px solid ${C.bd}`,
          borderRadius:12,padding:"12px 8px",textAlign:"center",cursor:"pointer"}}>
          <span style={{fontSize:22,display:"block",marginBottom:5}}>{a.icon}</span>
          <p style={{margin:0,color:C.t1,fontSize:12,fontWeight:600}}>{a.l}</p>
          <p style={{margin:"2px 0 0",color:C.t2,fontSize:10}}>{a.s}</p>
        </div>
      ))}
    </div>

    {/* Recent */}
    <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 10px"}}>RECENT ACTIVITY</p>
    {transactions.length===0?<p style={{color:C.t3,fontSize:13,textAlign:"center",padding:"20px 0"}}>No transactions yet. Start earning!</p>:
    transactions.slice(0,5).map((tx,i)=>(
      <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        padding:"10px 0",borderBottom:`1px solid ${C.bd}`}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:9,background:C.s2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>
            {tx.type==="survey"?"📋":tx.type==="ad_view"?"🎬":tx.type==="withdrawal"?"💳":tx.type==="referral"?"👥":"⭐"}
          </div>
          <div>
            <p style={{margin:0,color:C.t1,fontSize:13,fontWeight:500}}>{tx.description||tx.type}</p>
            <p style={{margin:0,color:C.t3,fontSize:11}}>{new Date(tx.created_at).toLocaleDateString("en-IN")}</p>
          </div>
        </div>
        <span style={{color:tx.coins>0?C.green:C.red,fontWeight:700,fontSize:13}}>
          {tx.coins>0?"+":""}{tx.coins}
        </span>
      </div>
    ))}
  </div>;
}

/* ─── EARN ─────────────────────────────────────────────────── */
function EarnScreen({userId,surveys,setSurveys,addToast,onCoinsEarned}){
  const[tab,setTab]=useState("surveys");
  const[adOn,setAdOn]=useState(false); const[adPct,setAdPct]=useState(0); const[adCd,setAdCd]=useState(0);
  const[saving,setSaving]=useState(false);

  const watchAd=async()=>{
    if(adCd>0||adOn)return;
    setAdOn(true); setAdPct(0);
    const iv=setInterval(()=>setAdPct(p=>{
      if(p>=100){
        clearInterval(iv); setAdOn(false); setAdCd(30);
        (async()=>{
          setSaving(true);
          await sb.post("ad_views",{user_id:userId,coins_earned:15,duration_seconds:30,device_id:DEVICE_ID});
          await sb.rpc("add_coins",{p_user_id:userId,p_coins:15,p_type:"ad_view",p_description:"Video Ad Reward"});
          onCoinsEarned(15,"Video Ad Reward");
          setSaving(false);
        })();
        const cd=setInterval(()=>setAdCd(c=>{if(c<=1){clearInterval(cd);return 0;}return c-1;}),1000);
        return 100;
      }
      return p+3.4;
    }),100);
  };

  const doSurvey=async(sv)=>{
    if(sv.done)return;
    setSaving(true);
    const{error}=await sb.post("survey_completions",{user_id:userId,survey_id:sv.id,
      provider:sv.by.toLowerCase().replace(/ /g,"_"),coins_earned:sv.coins,device_id:DEVICE_ID});
    if(!error){
      await sb.rpc("add_coins",{p_user_id:userId,p_coins:sv.coins,p_type:"survey",
        p_description:sv.title,p_ref_id:sv.id});
      setSurveys(s=>s.map(x=>x.id===sv.id?{...x,done:true}:x));
      onCoinsEarned(sv.coins,sv.title);
    } else addToast("Already completed or error. Try again.",C.red);
    setSaving(false);
  };

  const TASKS=[
    {title:"Install & Open Swiggy",coins:200,type:"Install",done:false},
    {title:"Rate EarnPK 5 Stars",coins:50,type:"Rate",done:false},
    {title:"Share via WhatsApp",coins:30,type:"Share",done:false},
    {title:"Join Telegram Channel",coins:40,type:"Join",done:false},
  ];

  const ETABS=[{id:"surveys",label:"Surveys"},{id:"ads",label:"Watch Ads"},{id:"tasks",label:"Tasks"}];

  return <div style={{flex:1,overflowY:"auto",padding:"0 16px 24px",position:"relative"}}>
    <div style={{padding:"14px 0 12px"}}>
      <h2 style={{color:C.t1,fontSize:20,fontWeight:800,margin:0}}>Earn Coins</h2>
      <p style={{color:C.t2,fontSize:12,margin:"3px 0 0"}}>Complete tasks to build your balance</p>
    </div>
    <div style={{display:"flex",background:C.s1,borderRadius:10,padding:3,marginBottom:16,gap:2}}>
      {ETABS.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,padding:"8px 4px",border:"none",cursor:"pointer",
        borderRadius:8,background:tab===t.id?C.s3:"transparent",color:tab===t.id?C.gold:C.t2,
        fontSize:11,fontWeight:600,fontFamily:"inherit"}}>{t.label}</button>)}
    </div>

    {tab==="surveys"&&<div style={{display:"flex",flexDirection:"column",gap:10}}>
      {surveys.map(sv=>(
        <div key={sv.id} style={{background:C.s1,border:`1px solid ${sv.done?C.bd:C.sky+"33"}`,
          borderRadius:13,padding:14,opacity:sv.done?.6:1}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
            <div style={{flex:1}}>
              <p style={{margin:"0 0 3px",color:C.t1,fontWeight:600,fontSize:14}}>{sv.title}</p>
              <p style={{margin:0,color:C.t3,fontSize:11}}>via {sv.by}</p>
            </div>
            <p style={{color:C.gold,fontWeight:800,fontSize:18,margin:0}}>{sv.coins}</p>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",gap:6}}>
              <span style={{background:C.s3,color:C.t2,fontSize:10,padding:"3px 8px",borderRadius:16}}>⏱ {sv.mins}</span>
              <span style={{background:sv.diff==="Easy"?C.greenD:sv.diff==="Medium"?C.goldD:C.redD,
                color:sv.diff==="Easy"?C.green:sv.diff==="Medium"?C.gold:C.red,
                fontSize:10,padding:"3px 8px",borderRadius:16,fontWeight:600}}>{sv.diff}</span>
            </div>
            <button onClick={()=>doSurvey(sv)} disabled={sv.done||saving}
              style={{background:sv.done?C.s3:`linear-gradient(90deg,#B8700A,${C.gold})`,
                color:sv.done?C.t3:"#0B1626",border:"none",borderRadius:8,padding:"7px 16px",
                fontWeight:700,fontSize:12,cursor:sv.done?"not-allowed":"pointer",fontFamily:"inherit"}}>
              {sv.done?"Completed":(saving?"…":"Start →")}
            </button>
          </div>
        </div>
      ))}
    </div>}

    {tab==="ads"&&<div>
      <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:14,padding:24,textAlign:"center",marginBottom:14}}>
        <div style={{width:64,height:64,borderRadius:16,background:C.s2,margin:"0 auto 14px",
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:28}}>🎬</div>
        <h3 style={{color:C.t1,fontWeight:700,fontSize:17,margin:"0 0 5px"}}>Watch Video Ads</h3>
        <p style={{color:C.t2,fontSize:13,margin:"0 0 20px"}}>Watch a 30-second ad and earn 15 coins instantly.</p>
        {adOn?<div>
          <div style={{background:C.s3,borderRadius:8,height:8,overflow:"hidden",marginBottom:10}}>
            <div style={{height:"100%",background:`linear-gradient(90deg,#B8700A,${C.gold})`,width:`${adPct}%`,transition:"width .1s",borderRadius:8}}/>
          </div>
          <p style={{color:C.t2,fontSize:12}}>Playing — {Math.round(adPct)}%</p>
        </div>:<Btn onClick={watchAd} disabled={adCd>0||saving}>{adCd>0?`Next ad in ${adCd}s`:"Watch Ad (+15 coins)"}</Btn>}
      </div>
      {[["Coins per ad","15"],["Daily limit","Unlimited"],["Cooldown","30 seconds"],["₹ value","₹3 per ad"]].map(([k,v])=>(
        <div key={k} style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:10,padding:"12px 14px",marginBottom:7,display:"flex",justifyContent:"space-between"}}>
          <span style={{color:C.t2,fontSize:13}}>{k}</span>
          <span style={{color:C.t1,fontWeight:600,fontSize:13}}>{v}</span>
        </div>
      ))}
    </div>}

    {tab==="tasks"&&<div style={{display:"flex",flexDirection:"column",gap:9}}>
      {TASKS.map((t,i)=>(
        <div key={i} style={{background:C.s1,border:`1px solid ${t.done?C.bd:C.green+"28"}`,
          borderRadius:12,padding:"13px 14px",opacity:t.done?.65:1,
          display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <p style={{margin:"0 0 3px",color:C.t1,fontWeight:600,fontSize:14}}>{t.title}</p>
            <span style={{background:C.greenD,color:C.green,fontSize:10,padding:"2px 7px",borderRadius:12,fontWeight:600}}>{t.type}</span>
          </div>
          <div style={{textAlign:"right"}}>
            <p style={{margin:"0 0 2px",color:C.gold,fontWeight:700,fontSize:15}}>+{t.coins}</p>
            <p style={{margin:0,color:t.done?C.green:C.t3,fontSize:11}}>{t.done?"Done ✓":"Tap →"}</p>
          </div>
        </div>
      ))}
    </div>}
  </div>;
}

/* ─── WALLET ───────────────────────────────────────────────── */
function WalletScreen({profile,transactions,withdrawals,userId,onWithdrawSuccess}){
  const[modal,setModal]=useState(false); const[method,setMethod]=useState("PhonePe");
  const[acct,setAcct]=useState(""); const[toast,setToast]=useState(null); const[loading,setLoading]=useState(false);
  const coins=profile?.coins_balance??0;

  const submit=async()=>{
    if(!acct.trim()||acct.length<5){setToast({m:"Enter a valid UPI ID or mobile number",c:C.red});return;}
    setLoading(true);
    const{data,error}=await sb.rpc("create_withdrawal",{p_user_id:userId,p_method:method.toLowerCase(),p_account:acct});
    if(error){
      // Fallback: try direct insert
      const rs=Math.floor(coins*0.2);
      await sb.post("withdrawals",{user_id:userId,coins_deducted:coins,amount_pkr:rs,
        payment_method:method.toLowerCase(),account_number:acct,status:"pending"});
      await sb.patch("users",`id=eq.${userId}`,{coins_balance:0});
    }
    setModal(false); setAcct("");
    onWithdrawSuccess(Math.floor(coins*0.2));
    setLoading(false);
  };

  const allTx=[...transactions].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

  return <div style={{flex:1,overflowY:"auto",padding:"0 16px 24px",position:"relative"}}>
    {toast&&<Toast msg={toast.m} color={toast.c} onDone={()=>setToast(null)}/>}
    <div style={{padding:"14px 0 12px"}}><h2 style={{color:C.t1,fontSize:20,fontWeight:800,margin:0}}>Wallet</h2></div>

    <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:16,padding:22,textAlign:"center",marginBottom:14,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,right:0,width:130,height:130,borderRadius:"50%",background:`radial-gradient(circle,${C.greenD} 0%,transparent 70%)`}}/>
      <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 4px"}}>AVAILABLE BALANCE</p>
      <div style={{display:"flex",alignItems:"baseline",gap:8,justifyContent:"center",marginBottom:4}}>
        <span style={{fontSize:44,fontWeight:800,color:C.gold,letterSpacing:-2,lineHeight:1}}>{coins.toLocaleString()}</span>
        <span style={{color:C.t2,fontSize:15}}>coins</span>
      </div>
      <p style={{color:C.green,fontSize:16,fontWeight:700,margin:"0 0 20px"}}>₹{(coins*0.2).toFixed(0)}</p>
      {coins>=1000?<Btn onClick={()=>setModal(true)}>Withdraw Funds</Btn>:
        <div>
          <div style={{background:C.s3,borderRadius:8,height:7,overflow:"hidden",marginBottom:8}}>
            <div style={{height:"100%",borderRadius:8,width:`${Math.min((coins/1000)*100,100)}%`,background:`linear-gradient(90deg,#B8700A,${C.gold})`}}/>
          </div>
          <p style={{color:C.t2,fontSize:12,margin:0}}>{1000-coins} more coins needed</p>
        </div>}
    </div>

    <div style={{display:"flex",gap:8,marginBottom:16}}>
      {[{l:"Total Earned",v:`${(profile?.total_coins_earned||0).toLocaleString()} coins`,c:C.gold},
        {l:"Withdrawn",v:`₹${(profile?.total_withdrawn_pkr||0).toFixed(0)}`,c:C.green}].map(s=>(
        <div key={s.l} style={{flex:1,background:C.s1,border:`1px solid ${C.bd}`,borderRadius:12,padding:"13px 12px"}}>
          <p style={{color:C.t2,fontSize:10,fontWeight:600,letterSpacing:.5,margin:"0 0 4px"}}>{s.l.toUpperCase()}</p>
          <p style={{color:s.c,fontWeight:700,fontSize:15,margin:0}}>{s.v}</p>
        </div>
      ))}
    </div>

    {/* Withdrawal history */}
    {withdrawals.length>0&&<><p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 10px"}}>WITHDRAWAL HISTORY</p>
    {withdrawals.map((w,i)=>(
      <div key={i} style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:12,padding:"12px 14px",marginBottom:8,
        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <p style={{margin:0,color:C.t1,fontWeight:600,fontSize:13}}>{w.payment_method?.toUpperCase()}</p>
          <p style={{margin:0,color:C.t3,fontSize:11}}>{new Date(w.created_at).toLocaleDateString("en-IN")}</p>
        </div>
        <div style={{textAlign:"right"}}>
          <p style={{margin:0,color:C.green,fontWeight:700,fontSize:14}}>₹{w.amount_pkr}</p>
          <span style={{background:w.status==="completed"?C.greenD:C.goldD,
            color:w.status==="completed"?C.green:C.gold,fontSize:10,padding:"2px 8px",borderRadius:10,fontWeight:600}}>
            {w.status?.toUpperCase()}
          </span>
        </div>
      </div>
    ))}</>}

    <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 10px"}}>RECENT TRANSACTIONS</p>
    {allTx.slice(0,8).map((tx,i)=>(
      <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${C.bd}`}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:9,background:C.s2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>
            {tx.type==="survey"?"📋":tx.type==="ad_view"?"🎬":tx.type==="withdrawal"?"💳":"⭐"}
          </div>
          <div>
            <p style={{margin:0,color:C.t1,fontSize:13}}>{tx.description||tx.type}</p>
            <p style={{margin:0,color:C.t3,fontSize:11}}>{new Date(tx.created_at).toLocaleDateString("en-IN")}</p>
          </div>
        </div>
        <span style={{color:tx.coins>0?C.green:C.red,fontWeight:700,fontSize:13}}>{tx.coins>0?"+":""}{tx.coins}</span>
      </div>
    ))}

    {/* Withdraw Modal */}
    {modal&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",zIndex:200,display:"flex",alignItems:"flex-end"}}
      onClick={e=>e.target===e.currentTarget&&setModal(false)}>
      <div style={{width:"100%",background:C.s1,borderRadius:"20px 20px 0 0",padding:"22px 18px 44px"}}>
        <div style={{width:36,height:4,background:C.s3,borderRadius:2,margin:"0 auto 20px"}}/>
        <h3 style={{color:C.t1,fontWeight:700,fontSize:17,margin:"0 0 18px"}}>Withdrawal Request</h3>
        <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 8px"}}>PAYMENT METHOD</p>
        <div style={{display:"flex",gap:8,marginBottom:16}}>
          {["PhonePe","Paytm","UPI"].map(m=><button key={m} onClick={()=>setMethod(m)} style={{flex:1,padding:12,
            border:`1.5px solid ${method===m?C.gold:C.bd}`,background:method===m?C.goldD:C.s2,
            color:method===m?C.gold:C.t2,borderRadius:10,fontWeight:600,cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>
            {m}</button>)}
        </div>
        <Field label={method==="UPI"?"UPI ID":"Registered Mobile"} value={acct} onChange={e=>setAcct(e.target.value)}
          placeholder={method==="UPI"?"name@upi":"98XXXXXXXX"}/>
        <div style={{background:C.s2,border:`1px solid ${C.bd}`,borderRadius:10,padding:14,marginBottom:18}}>
          {[["Coins",coins.toLocaleString()],["Amount",`₹${(coins*0.2).toFixed(0)}`],
            ["Method",method],["Processing","1–3 business days"]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
              <span style={{color:C.t2,fontSize:13}}>{k}</span>
              <span style={{color:C.t1,fontWeight:600,fontSize:13}}>{v}</span>
            </div>
          ))}
        </div>
        <Btn onClick={submit} disabled={loading}>{loading?<Spin/>:"Confirm Withdrawal"}</Btn>
      </div>
    </div>}
  </div>;
}

/* ─── ACCOUNT + SUB-SCREENS ────────────────────────────────── */
function AccountScreen({profile,notifications,setNotifications,userId,kycDone,setKycDone}){
  const[sub,setSub]=useState(null);
  const unread=notifications.filter(n=>!n.is_read).length;
  if(sub==="notif")return<NotifScreen notifs={notifications} setNotifs={setNotifications} userId={userId} onBack={()=>setSub(null)}/>;
  if(sub==="kyc")return<KYCScreen profile={profile} userId={userId} kycDone={kycDone} setKycDone={setKycDone} onBack={()=>setSub(null)}/>;
  if(sub==="referral")return<ReferralScreen profile={profile} onBack={()=>setSub(null)}/>;
  if(sub==="about")return<InfoPage title="About EarnPK" content={LEGAL.about} onBack={()=>setSub(null)}/>;
  if(sub==="privacy")return<InfoPage title="Privacy Policy" content={LEGAL.privacy} onBack={()=>setSub(null)}/>;
  if(sub==="terms")return<InfoPage title="Terms of Service" content={LEGAL.terms} onBack={()=>setSub(null)}/>;
  if(sub==="faq")return<FAQPage onBack={()=>setSub(null)}/>;
  const lvlC={Bronze:"#CD7F32",Silver:"#C0C0C0",Gold:C.gold,Diamond:"#88CCFF"}[profile?.level||"Bronze"];
  const MENU=[
    {sec:"Earnings",items:[{ic:Ic.people(),l:"Refer & Earn",s:`${profile?.referral_code||"—"} · Share & earn`,id:"referral"}]},
    {sec:"Account",items:[
      {ic:Ic.bell(),l:"Notifications",s:unread>0?`${unread} unread`:"All caught up",id:"notif",badge:unread},
      {ic:Ic.shield(),l:"KYC Verification",s:kycDone?"Identity verified ✓":"Required for withdrawal",id:"kyc"},
    ]},
    {sec:"Support",items:[
      {ic:Ic.help(),l:"Help & FAQ",s:"Common questions",id:"faq"},
      {ic:Ic.info(),l:"About EarnPK",s:"App info & mission",id:"about"},
    ]},
    {sec:"Legal",items:[
      {ic:Ic.doc(),l:"Privacy Policy",s:"How we handle your data",id:"privacy"},
      {ic:Ic.doc(),l:"Terms of Service",s:"Rules and conditions",id:"terms"},
    ]},
    {sec:"",items:[{ic:Ic.logout(),l:"Log Out",s:"",id:"logout",danger:true}]},
  ];
  return <div style={{flex:1,overflowY:"auto",padding:"0 16px 24px"}}>
    <div style={{padding:"14px 0 12px"}}><h2 style={{color:C.t1,fontSize:20,fontWeight:800,margin:0}}>Account</h2></div>
    <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:14,padding:18,display:"flex",alignItems:"center",gap:14,marginBottom:20}}>
      <div style={{width:56,height:56,borderRadius:14,background:`linear-gradient(135deg,#B8700A,${C.gold})`,
        display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:800,color:"#0B1626",flexShrink:0}}>
        {(profile?.full_name||"U").charAt(0).toUpperCase()}
      </div>
      <div style={{flex:1}}>
        <p style={{margin:"0 0 2px",color:C.t1,fontWeight:700,fontSize:16}}>{profile?.full_name||"User"}</p>
        <p style={{margin:"0 0 5px",color:C.t2,fontSize:12}}>+91{profile?.phone||""}</p>
        <span style={{background:`${lvlC}22`,border:`1px solid ${lvlC}55`,color:lvlC,fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:12}}>
          {profile?.level||"Bronze"} Member
        </span>
      </div>
      <div style={{textAlign:"right"}}>
        <p style={{margin:"0 0 2px",color:C.gold,fontWeight:800,fontSize:18}}>{(profile?.coins_balance||0).toLocaleString()}</p>
        <p style={{margin:0,color:C.t3,fontSize:10}}>coins</p>
      </div>
    </div>
    {MENU.map((g,gi)=>(
      <div key={gi} style={{marginBottom:16}}>
        {g.sec&&<p style={{color:C.t3,fontSize:10,fontWeight:600,letterSpacing:1,margin:"0 0 6px",textTransform:"uppercase"}}>{g.sec}</p>}
        <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:12,overflow:"hidden"}}>
          {g.items.map((item,ii)=>(
            <div key={ii} onClick={()=>setSub(item.id)} style={{display:"flex",alignItems:"center",gap:12,
              padding:"14px 14px",cursor:"pointer",borderBottom:ii<g.items.length-1?`1px solid ${C.bd}`:"none"}}>
              <div style={{width:36,height:36,borderRadius:9,background:C.s2,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{item.ic}</div>
              <div style={{flex:1}}>
                <p style={{margin:0,color:item.danger?C.red:C.t1,fontWeight:600,fontSize:14}}>{item.l}</p>
                {item.s&&<p style={{margin:"1px 0 0",color:C.t3,fontSize:11}}>{item.s}</p>}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:7}}>
                {item.badge>0&&<span style={{background:C.red,color:"#fff",fontSize:9,fontWeight:800,width:17,height:17,
                  borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center"}}>{item.badge}</span>}
                {!item.danger&&Ic.chevron()}
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
    <p style={{color:C.t3,fontSize:11,textAlign:"center",marginTop:4}}>EarnPK v1.0.0 · India</p>
  </div>;
}

function NotifScreen({notifs,setNotifs,userId,onBack}){
  const markAll=async()=>{
    await sb.patch("notifications",`user_id=eq.${userId}`,{is_read:true});
    setNotifs(n=>n.map(x=>({...x,is_read:true})));
  };
  return <div style={{flex:1,overflowY:"auto"}}>
    <TopBar title="Notifications" onBack={onBack} right={<button onClick={markAll} style={{background:"none",border:"none",cursor:"pointer",color:C.gold,fontSize:12,fontWeight:600,fontFamily:"inherit"}}>Mark all read</button>}/>
    <div style={{padding:"12px 16px 24px"}}>
      {notifs.length===0&&<p style={{color:C.t3,textAlign:"center",padding:"30px 0",fontSize:13}}>No notifications yet.</p>}
      {notifs.map(n=>(
        <div key={n.id} onClick={async()=>{await sb.patch("notifications",`id=eq.${n.id}`,{is_read:true});
          setNotifs(x=>x.map(i=>i.id===n.id?{...i,is_read:true}:i));}}
          style={{background:n.is_read?C.s1:C.s2,border:`1px solid ${n.is_read?C.bd:C.sky+"33"}`,
            borderRadius:12,padding:14,marginBottom:9,display:"flex",gap:12,cursor:"pointer"}}>
          <div style={{width:38,height:38,borderRadius:10,background:`${C.sky}20`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:C.sky}}/>
          </div>
          <div style={{flex:1}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
              <p style={{margin:0,color:n.is_read?C.t2:C.t1,fontWeight:n.is_read?500:700,fontSize:14}}>{n.title}</p>
              {!n.is_read&&<div style={{width:7,height:7,borderRadius:"50%",background:C.sky,marginTop:3}}/>}
            </div>
            <p style={{margin:0,color:C.t2,fontSize:12}}>{n.body}</p>
            <p style={{margin:"4px 0 0",color:C.t3,fontSize:11}}>{new Date(n.created_at).toLocaleDateString("en-IN")}</p>
          </div>
        </div>
      ))}
    </div>
  </div>;
}

function KYCScreen({profile,userId,kycDone,setKycDone,onBack}){
  const[step,setStep]=useState(kycDone?3:0); const[aadhaar,setAadhaar]=useState(""); const[loading,setLoading]=useState(false);
  const submit=async()=>{
    if(aadhaar.replace(/\D/g,"").length<12)return;
    setLoading(true);
    await sb.post("kyc_verifications",{user_id:userId,cnic_number:aadhaar,status:"submitted"});
    await sb.patch("users",`id=eq.${userId}`,{kyc_status:"submitted"});
    setTimeout(()=>{setKycDone(true);setStep(3);setLoading(false);},1500);
  };
  const STEPS=["Personal","Aadhaar","Selfie","Done"];
  return <div style={{flex:1,overflowY:"auto"}}>
    <TopBar title="KYC Verification" onBack={onBack}/>
    <div style={{padding:"16px 18px 28px"}}>
      <div style={{display:"flex",alignItems:"center",marginBottom:24}}>
        {STEPS.map((s,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",flex:i<STEPS.length-1?1:"none"}}>
            <div style={{width:26,height:26,borderRadius:"50%",background:step>i?C.green:step===i?C.gold:C.s3,
              border:`1.5px solid ${step>=i?(step>i?C.green:C.gold):C.bd}`,display:"flex",alignItems:"center",
              justifyContent:"center",fontSize:11,fontWeight:700,color:step>=i?"#0B1626":C.t3,flexShrink:0}}>
              {step>i?"✓":i+1}
            </div>
            {i<STEPS.length-1&&<div style={{flex:1,height:1.5,background:step>i?C.green:C.bd,margin:"0 4px"}}/>}
          </div>
        ))}
      </div>
      {step===3?<div style={{textAlign:"center",padding:"24px 0"}}>
        <div style={{width:72,height:72,borderRadius:"50%",background:C.greenD,margin:"0 auto 16px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34}}>✅</div>
        <h3 style={{color:C.green,fontSize:20,fontWeight:800,margin:"0 0 8px"}}>Verification Submitted</h3>
        <p style={{color:C.t2,fontSize:13,margin:"0 0 24px",lineHeight:1.7}}>Your KYC is under review. You'll be notified once approved (usually within 24 hours).</p>
        <Btn onClick={onBack}>Back to Account</Btn>
      </div>:step===0?<div>
        <h3 style={{color:C.t1,fontWeight:700,margin:"0 0 16px",fontSize:17}}>Personal Information</h3>
        {[["Full Name",profile?.full_name||""],["Phone",`+91${profile?.phone||""}`]].map(([l,v])=>(
          <div key={l} style={{marginBottom:12}}>
            <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 5px"}}>{l.toUpperCase()}</p>
            <div style={{background:C.s3,border:`1px solid ${C.bd}`,borderRadius:10,padding:"12px 13px",color:C.t2,fontSize:14}}>{v}</div>
          </div>
        ))}
        <Btn onClick={()=>setStep(1)}>Continue →</Btn>
      </div>:step===1?<div>
        <h3 style={{color:C.t1,fontWeight:700,margin:"0 0 16px",fontSize:17}}>Aadhaar Verification</h3>
        <Field label="Aadhaar Number (12 digits)" value={aadhaar} onChange={e=>setAadhaar(e.target.value.replace(/\D/g,"").slice(0,12))} placeholder="XXXX XXXX XXXX"/>
        <div style={{background:C.s2,border:`1px dashed ${C.bd}`,borderRadius:12,padding:20,textAlign:"center",cursor:"pointer",marginBottom:16}}>
          <p style={{fontSize:28,margin:"0 0 6px"}}>📷</p>
          <p style={{color:C.t2,fontSize:13,margin:0}}>Upload Aadhaar photo</p>
          <p style={{color:C.t3,fontSize:11,margin:"3px 0 0"}}>Front side · JPEG or PNG</p>
        </div>
        <Btn onClick={()=>setStep(2)} disabled={aadhaar.replace(/\D/g,"").length<12}>Continue →</Btn>
      </div>:step===2?<div>
        <h3 style={{color:C.t1,fontWeight:700,margin:"0 0 16px",fontSize:17}}>Selfie with Aadhaar</h3>
        <div style={{background:C.s2,border:`1px dashed ${C.bd}`,borderRadius:12,padding:28,textAlign:"center",cursor:"pointer",marginBottom:14}}>
          <p style={{fontSize:44,margin:"0 0 8px"}}>🤳</p>
          <p style={{color:C.t2,fontSize:13,margin:0}}>Take a selfie holding your Aadhaar</p>
          <p style={{color:C.t3,fontSize:11,margin:"3px 0 0"}}>Face and Aadhaar must be clearly visible</p>
        </div>
        <Btn onClick={submit} disabled={loading}>{loading?"Submitting…":"Submit KYC"}</Btn>
      </div>:null}
    </div>
  </div>;
}

function ReferralScreen({profile,onBack}){
  const code=profile?.referral_code||"EPK0000"; const[copied,setCopied]=useState(false);
  const copy=()=>{setCopied(true);setTimeout(()=>setCopied(false),2200);};
  return <div style={{flex:1,overflowY:"auto"}}>
    <TopBar title="Refer & Earn" onBack={onBack}/>
    <div style={{padding:"16px 18px 28px"}}>
      <div style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:14,padding:22,textAlign:"center",marginBottom:16}}>
        <p style={{fontSize:42,margin:"0 0 10px"}}>🎁</p>
        <h3 style={{color:C.t1,fontWeight:800,fontSize:19,margin:"0 0 8px"}}>Invite Friends, Earn Together</h3>
        <p style={{color:C.t2,fontSize:13,margin:"0 0 18px",lineHeight:1.7}}>You earn <b style={{color:C.gold}}>50 coins</b> · Friend gets <b style={{color:C.green}}>25 welcome coins</b></p>
        <div style={{display:"flex",gap:8}}>
          {[["Your Reward","50 coins",C.gold],["Referred","0 friends",C.sky],["Their Bonus","25 coins",C.green]].map(([l,v,col])=>(
            <div key={l} style={{flex:1,background:C.s2,borderRadius:10,padding:"12px 6px",textAlign:"center"}}>
              <p style={{color:col,fontWeight:800,fontSize:16,margin:0}}>{v}</p>
              <p style={{color:C.t3,fontSize:10,margin:"2px 0 0"}}>{l}</p>
            </div>
          ))}
        </div>
      </div>
      <p style={{color:C.t2,fontSize:11,fontWeight:600,letterSpacing:1,margin:"0 0 8px"}}>YOUR CODE</p>
      <div style={{display:"flex",gap:9,marginBottom:20}}>
        <div style={{flex:1,background:C.s2,border:`1.5px dashed ${C.goldB}`,borderRadius:10,padding:"13px 0",textAlign:"center"}}>
          <span style={{color:C.gold,fontWeight:800,fontSize:22,letterSpacing:5}}>{code}</span>
        </div>
        <button onClick={copy} style={{background:copied?C.green:C.gold,color:"#0B1626",border:"none",borderRadius:10,
          padding:"13px 16px",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"inherit",minWidth:72}}>
          {copied?"Copied ✓":"Copy"}
        </button>
      </div>
      {["Share your referral code with a friend","Friend registers on EarnPK with your code",
        "They verify their phone number","Both accounts receive coins instantly! 🎉"].map((s,i)=>(
        <div key={i} style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:12}}>
          <div style={{width:24,height:24,borderRadius:6,background:C.goldD,border:`1px solid ${C.goldB}`,
            display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:C.gold,fontWeight:700,fontSize:12}}>{i+1}</div>
          <p style={{color:C.t2,fontSize:13,margin:0,lineHeight:1.6,paddingTop:2}}>{s}</p>
        </div>
      ))}
    </div>
  </div>;
}

function InfoPage({title,content,onBack}){
  return <div style={{flex:1,overflowY:"auto"}}>
    <TopBar title={title} onBack={onBack}/>
    <div style={{padding:"14px 18px 32px",color:C.t2,fontSize:13,lineHeight:1.85}}>
      <pre style={{whiteSpace:"pre-wrap",fontFamily:"inherit",margin:0}}>{content}</pre>
    </div>
  </div>;
}

function FAQPage({onBack}){
  const[open,setOpen]=useState(null);
  return <div style={{flex:1,overflowY:"auto"}}>
    <TopBar title="Help & FAQ" onBack={onBack}/>
    <div style={{padding:"14px 16px 28px"}}>
      <p style={{color:C.t2,fontSize:13,margin:"0 0 16px",lineHeight:1.7}}>
        Still need help? Email <span style={{color:C.gold}}>support@earnpk.in</span>
      </p>
      {LEGAL.faq.map((f,i)=>(
        <div key={i} style={{background:C.s1,border:`1px solid ${C.bd}`,borderRadius:12,marginBottom:8,overflow:"hidden"}}>
          <div onClick={()=>setOpen(open===i?null:i)} style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",padding:"14px 14px",cursor:"pointer"}}>
            <p style={{color:C.t1,fontWeight:600,fontSize:14,margin:0,flex:1,paddingRight:10}}>{f.q}</p>
            <svg width="16" height="16" viewBox="0 0 24 24" fill={C.t3}
              style={{transform:open===i?"rotate(90deg)":"rotate(0deg)",transition:"transform .2s",flexShrink:0}}>
              <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
            </svg>
          </div>
          {open===i&&<div style={{padding:"0 14px 14px",borderTop:`1px solid ${C.bd}`}}>
            <p style={{color:C.t2,fontSize:13,margin:"12px 0 0",lineHeight:1.75}}>{f.a}</p>
          </div>}
        </div>
      ))}
    </div>
  </div>;
}

/* ─── MAIN APP ─────────────────────────────────────────────── */
function MainApp({userId,name,phone}){
  const[tab,setTab]=useState("home");
  const[profile,setProfile]=useState({full_name:name,phone,coins_balance:0,total_coins_earned:0,streak_days:0,level:"Bronze"});
  const[transactions,setTransactions]=useState([]);
  const[withdrawals,setWithdrawals]=useState([]);
  const[notifications,setNotifications]=useState([]);
  const[surveys,setSurveys]=useState(MOCK_SURVEYS);
  const[kycDone,setKycDone]=useState(false);
  const[toast,setToast]=useState(null);
  const addToast=(m,c=C.green)=>setToast({m,c});

  const loadData=async()=>{
    const[prof,txns,wds,notifs]=await Promise.all([
      sb.get("users",`id=eq.${userId}&select=*`),
      sb.get("transactions",`user_id=eq.${userId}&order=created_at.desc&limit=30`),
      sb.get("withdrawals",`user_id=eq.${userId}&order=created_at.desc`),
      sb.get("notifications",`user_id=eq.${userId}&order=created_at.desc`),
    ]);
    if(prof.data?.length)setProfile(prof.data[0]);
    if(txns.data)setTransactions(txns.data);
    if(wds.data)setWithdrawals(wds.data);
    if(notifs.data)setNotifications(notifs.data);
  };

  useEffect(()=>{ loadData(); },[]);

  const onCoinsEarned=async(coins,label)=>{
    setProfile(p=>({...p,coins_balance:(p.coins_balance||0)+coins,total_coins_earned:(p.total_coins_earned||0)+coins}));
    addToast(`+${coins} Coins Added!`,C.green);
    setTimeout(loadData,1000);
  };

  const onWithdrawSuccess=async(rs)=>{
    setProfile(p=>({...p,coins_balance:0,total_withdrawn_pkr:(p.total_withdrawn_pkr||0)+rs}));
    addToast(`₹${rs} withdrawal submitted!`,C.green);
    setTimeout(loadData,1000);
  };

  const claimDailyBonus=async()=>{
    const{data}=await sb.rpc("claim_daily_bonus",{p_user_id:userId});
    if(data>0){ addToast(`+${data} Daily Bonus!`,C.gold); loadData(); }
    else addToast("Already claimed today",C.t2);
  };

  const unread=notifications.filter(n=>!n.is_read).length;

  return <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column"}}>
    {toast&&<Toast msg={toast.m} color={toast.c} onDone={()=>setToast(null)}/>}
    <StatusBar/>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 18px 8px",borderBottom:`1px solid ${C.bd}`}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <div style={{width:26,height:26,borderRadius:7,background:`linear-gradient(135deg,#B8700A,${C.gold})`,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#0B1626"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>
        </div>
        <span style={{color:C.t1,fontWeight:800,fontSize:16,letterSpacing:-.3}}>Earn<span style={{color:C.gold}}>PK</span></span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:5,background:C.greenD,border:`1px solid ${C.green}30`,borderRadius:16,padding:"3px 10px"}}>
        <div style={{width:6,height:6,borderRadius:"50%",background:C.green}}/>
        <span style={{color:C.green,fontSize:10,fontWeight:600,letterSpacing:.5}}>ONLINE</span>
      </div>
    </div>
    <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>
      {tab==="home"&&<HomeScreen profile={profile} transactions={transactions} setTab={setTab} onRefresh={claimDailyBonus}/>}
      {tab==="earn"&&<EarnScreen userId={userId} surveys={surveys} setSurveys={setSurveys} addToast={addToast} onCoinsEarned={onCoinsEarned}/>}
      {tab==="wallet"&&<WalletScreen profile={profile} transactions={transactions} withdrawals={withdrawals} userId={userId} onWithdrawSuccess={onWithdrawSuccess}/>}
      {tab==="account"&&<AccountScreen profile={profile} notifications={notifications} setNotifications={setNotifications} userId={userId} kycDone={kycDone} setKycDone={setKycDone}/>}
    </div>
    <BottomNav tab={tab} setTab={setTab} badge={unread}/>
  </div>;
}

/* ─── ROOT ─────────────────────────────────────────────────── */
export default function UserApp(){
  const[screen,setScreen]=useState("splash");
  const[session,setSession]=useState(null);
  useEffect(()=>{setupLogger();},[]);
  const handleLogin=(s)=>{_currentUserId=s.userId;setSession(s);setScreen("otp");logErr("info","Login: "+s.name,"auth");};
  return <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"100vh",background:"#030609"}}>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap');
      *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;margin:0;padding:0;}
      ::-webkit-scrollbar{display:none;}
      body{font-family:'Outfit',system-ui,sans-serif;}
      @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-8px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}
      @keyframes spin{to{transform:rotate(360deg);}}
    `}</style>
    <div style={{width:390,height:844,background:C.bg,borderRadius:46,border:"9px solid #101820",
      boxShadow:"0 40px 120px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,255,255,.04)",
      display:"flex",flexDirection:"column",overflow:"hidden",fontFamily:"'Outfit',system-ui,sans-serif",position:"relative"}}>
      <div style={{position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",
        width:108,height:26,background:"#101820",borderRadius:"0 0 16px 16px",zIndex:40}}/>
      {screen==="splash"&&<SplashScreen onDone={()=>setScreen("onboard")}/>}
      {screen==="onboard"&&<OnboardingScreen onDone={()=>setScreen("auth")}/>}
      {screen==="auth"&&<RegisterScreen onNext={handleLogin}/>}
      {screen==="otp"&&<OTPScreen phone={session?.phone} onVerify={()=>setScreen("app")}/>}
      {screen==="app"&&session&&<MainApp userId={session.userId} name={session.name} phone={session.phone}/>}
    </div>
  </div>;
}
