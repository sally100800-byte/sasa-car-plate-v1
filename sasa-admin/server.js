"use strict";
const express=require("express");
const session=require("express-session");
const PgStore=require("connect-pg-simple")(session);
const {Pool}=require("pg");
const bcrypt=require("bcryptjs");
const helmet=require("helmet");
const rateLimit=require("express-rate-limit");
const path=require("path");
const app=express();
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_URL?{rejectUnauthorized:false}:false});
const PORT=process.env.PORT||3000;
app.set("trust proxy",1);
app.use(helmet({contentSecurityPolicy:{directives:{"default-src":["'self'"],"style-src":["'self'","'unsafe-inline'"],"script-src":["'self'"],"img-src":["'self'","data:","https:"],"frame-src":["https://sally100800-byte.github.io"],"connect-src":["'self'"]}}}));
app.use(express.json({limit:"1mb"}));
app.use(session({store:new PgStore({pool,tableName:"user_sessions",createTableIfMissing:true}),secret:process.env.SESSION_SECRET||"dev-only-change-me",resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:8*60*60*1000}}));
const loginLimiter=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:true,legacyHeaders:false});
async function init(){
 await pool.query(\`CREATE TABLE IF NOT EXISTS staff(id BIGSERIAL PRIMARY KEY,username TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,display_name TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('owner','manager','staff')),active BOOLEAN NOT NULL DEFAULT TRUE,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())\`);
 await pool.query(\`CREATE TABLE IF NOT EXISTS customers(id BIGSERIAL PRIMARY KEY,name TEXT NOT NULL,phone TEXT,email TEXT,birthday DATE,notes TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())\`);
 await pool.query(\`CREATE TABLE IF NOT EXISTS analyses(id BIGSERIAL PRIMARY KEY,customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,analysis_type TEXT NOT NULL CHECK(analysis_type IN ('birthday','phone','plate','life_path')),subject TEXT NOT NULL,result JSONB NOT NULL DEFAULT '{}'::jsonb,created_by BIGINT REFERENCES staff(id) ON DELETE SET NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())\`);
 await pool.query(\`CREATE TABLE IF NOT EXISTS audit_logs(id BIGSERIAL PRIMARY KEY,staff_id BIGINT REFERENCES staff(id) ON DELETE SET NULL,action TEXT NOT NULL,detail JSONB NOT NULL DEFAULT '{}'::jsonb,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())\`);
 const username=process.env.ADMIN_USERNAME,password=process.env.ADMIN_PASSWORD,display=process.env.ADMIN_NAME||"SASA 創辦人";
 if(username&&password){
  const exists=await pool.query("SELECT id FROM staff WHERE username=$1",[username]);
  if(!exists.rowCount){const hash=await bcrypt.hash(password,12);await pool.query("INSERT INTO staff(username,password_hash,display_name,role) VALUES($1,$2,$3,'owner')",[username,hash,display]);}
 }
}
function auth(req,res,next){if(!req.session.staff)return res.status(401).json({error:"請先登入"});next();}
function owner(req,res,next){if(req.session.staff?.role!=="owner")return res.status(403).json({error:"只有創辦人可以執行此操作"});next();}
async function audit(req,action,detail={}){await pool.query("INSERT INTO audit_logs(staff_id,action,detail) VALUES($1,$2,$3)",[req.session.staff?.id||null,action,detail]);}
app.post("/api/login",loginLimiter,async(req,res)=>{try{const {username,password}=req.body||{};if(!username||!password)return res.status(400).json({error:"請輸入帳號及密碼"});const q=await pool.query("SELECT id,username,password_hash,display_name,role,active FROM staff WHERE username=$1",[String(username).trim()]);const u=q.rows[0];if(!u||!u.active||!(await bcrypt.compare(String(password),u.password_hash)))return res.status(401).json({error:"帳號或密碼錯誤"});req.session.regenerate(async err=>{if(err)return res.status(500).json({error:"登入失敗"});req.session.staff={id:u.id,username:u.username,name:u.display_name,role:u.role};await audit(req,"login");res.json({staff:req.session.staff});});}catch(e){res.status(500).json({error:"登入服務暫時無法使用"});}});
app.post("/api/logout",auth,async(req,res)=>{await audit(req,"logout");req.session.destroy(()=>res.json({ok:true}));});
app.get("/api/me",(req,res)=>res.json({staff:req.session.staff||null}));
app.get("/api/dashboard",auth,async(req,res)=>{const [c,a,s]=await Promise.all([pool.query("SELECT COUNT(*)::int n FROM customers"),pool.query("SELECT COUNT(*)::int n FROM analyses"),pool.query("SELECT COUNT(*)::int n FROM staff WHERE active=true")]);res.json({customers:c.rows[0].n,analyses:a.rows[0].n,staff:s.rows[0].n});});
app.get("/api/customers",auth,async(req,res)=>{const q=String(req.query.q||"").slice(0,100);const r=await pool.query("SELECT id,name,phone,email,birthday,notes,created_at FROM customers WHERE name ILIKE $1 OR COALESCE(phone,'') ILIKE $1 ORDER BY created_at DESC LIMIT 200",[\`%\${q}%\`]);res.json(r.rows);});
app.post("/api/customers",auth,async(req,res)=>{const {name,phone,email,birthday,notes}=req.body||{};if(!String(name||"").trim())return res.status(400).json({error:"客戶姓名必填"});const r=await pool.query("INSERT INTO customers(name,phone,email,birthday,notes) VALUES($1,$2,$3,$4,$5) RETURNING *",[String(name).trim(),phone||null,email||null,birthday||null,notes||null]);await audit(req,"customer.create",{id:r.rows[0].id});res.status(201).json(r.rows[0]);});
app.put("/api/customers/:id",auth,async(req,res)=>{const {name,phone,email,birthday,notes}=req.body||{};const r=await pool.query("UPDATE customers SET name=$1,phone=$2,email=$3,birthday=$4,notes=$5,updated_at=NOW() WHERE id=$6 RETURNING *",[String(name||"").trim(),phone||null,email||null,birthday||null,notes||null,req.params.id]);if(!r.rowCount)return res.status(404).json({error:"找不到客戶"});await audit(req,"customer.update",{id:req.params.id});res.json(r.rows[0]);});
app.delete("/api/customers/:id",auth,owner,async(req,res)=>{await pool.query("DELETE FROM customers WHERE id=$1",[req.params.id]);await audit(req,"customer.delete",{id:req.params.id});res.json({ok:true});});
app.get("/api/analyses",auth,async(req,res)=>{const r=await pool.query("SELECT a.id,a.analysis_type,a.subject,a.result,a.created_at,c.name customer_name,s.display_name created_by FROM analyses a LEFT JOIN customers c ON c.id=a.customer_id LEFT JOIN staff s ON s.id=a.created_by ORDER BY a.created_at DESC LIMIT 300");res.json(r.rows);});
app.post("/api/analyses",auth,async(req,res)=>{const {customer_id,analysis_type,subject,result}=req.body||{};if(!["birthday","phone","plate","life_path"].includes(analysis_type)||!String(subject||"").trim())return res.status(400).json({error:"分析類型或分析標的無效"});const r=await pool.query("INSERT INTO analyses(customer_id,analysis_type,subject,result,created_by) VALUES($1,$2,$3,$4,$5) RETURNING *",[customer_id||null,analysis_type,String(subject).slice(0,100),JSON.stringify(result||{}),req.session.staff.id]);await audit(req,"analysis.create",{id:r.rows[0].id,type:analysis_type});res.status(201).json(r.rows[0]);});
app.get("/api/staff",auth,owner,async(req,res)=>{const r=await pool.query("SELECT id,username,display_name,role,active,created_at FROM staff ORDER BY created_at DESC");res.json(r.rows);});
app.post("/api/staff",auth,owner,async(req,res)=>{const {username,password,display_name,role="staff"}=req.body||{};if(!/^[a-zA-Z0-9._-]{4,40}$/.test(username||"")||String(password||"").length<12||!String(display_name||"").trim()||!["manager","staff"].includes(role))return res.status(400).json({error:"帳號至少4碼、密碼至少12碼，角色限管理人員或一般員工"});try{const hash=await bcrypt.hash(password,12);const r=await pool.query("INSERT INTO staff(username,password_hash,display_name,role) VALUES($1,$2,$3,$4) RETURNING id,username,display_name,role,active",[username,hash,display_name,role]);await audit(req,"staff.create",{id:r.rows[0].id});res.status(201).json(r.rows[0]);}catch(e){res.status(409).json({error:"帳號已存在或資料無效"});}});
app.patch("/api/staff/:id",auth,owner,async(req,res)=>{const {active,role}=req.body||{};if(String(req.params.id)===String(req.session.staff.id))return res.status(400).json({error:"不能停用或降權自己的創辦人帳號"});const r=await pool.query("UPDATE staff SET active=COALESCE($1,active),role=COALESCE($2,role) WHERE id=$3 AND role<>'owner' RETURNING id,username,display_name,role,active",[typeof active==="boolean"?active:null,["manager","staff"].includes(role)?role:null,req.params.id]);if(!r.rowCount)return res.status(404).json({error:"找不到可管理的員工"});await audit(req,"staff.update",{id:req.params.id});res.json(r.rows[0]);});
app.get("/api/audit",auth,owner,async(req,res)=>{const r=await pool.query("SELECT l.id,l.action,l.detail,l.created_at,s.display_name FROM audit_logs l LEFT JOIN staff s ON s.id=l.staff_id ORDER BY l.created_at DESC LIMIT 200");res.json(r.rows);});
app.use(express.static(path.join(__dirname,"public")));
app.get(["/admin","/admin/"],(req,res)=>res.sendFile(path.join(__dirname,"public","admin.html")));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({error:"系統發生錯誤，請稍後再試"});});
init().then(()=>app.listen(PORT,"0.0.0.0",()=>console.log("SASA Admin listening on "+PORT))).catch(e=>{console.error("Database initialization failed",e);process.exit(1);});
