import { supabase } from "./supabase.js";
const list=document.getElementById("commentsList"), statusBox=document.getElementById("status");
function showStatus(message){statusBox.textContent=message;statusBox.classList.add("show")}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text??"");return n}
function dateText(v){if(!v)return "Date unavailable";const d=new Date(v);return Number.isNaN(d.getTime())?"Date unavailable":d.toLocaleString()}
async function loadComments(){
 list.replaceChildren(el("div","loading","Loading comments..."));
 const {data:comments,error}=await supabase.from("comments").select("id,text,movie_id,user_id,created_at").order("created_at",{ascending:false});
 if(error){list.replaceChildren(el("div","error","Comments load nahi hue: "+error.message));return}
 if(!comments?.length){list.replaceChildren(el("div","empty","No comments found."));return}
 const movieIds=[...new Set(comments.map(c=>c.movie_id).filter(Boolean).map(String))], userIds=[...new Set(comments.map(c=>c.user_id).filter(Boolean))];
 const [mr,pr]=await Promise.all([movieIds.length?supabase.from("movies").select("id,title").in("id",movieIds):Promise.resolve({data:[]}),userIds.length?supabase.from("profiles").select("id,name,username,full_name").in("id",userIds):Promise.resolve({data:[]})]);
 const movies=Object.fromEntries((mr.data||[]).map(m=>[String(m.id),m.title||"Movie"])),profiles=Object.fromEntries((pr.data||[]).map(p=>[p.id,p.name||p.full_name||p.username||"User"]));
 list.replaceChildren();
 comments.forEach(c=>{
  const card=el("article","item");card.appendChild(el("h3","",profiles[c.user_id]||(c.user_id?"User: "+c.user_id:"Guest User")));card.appendChild(el("p","",c.text||"Empty comment"));
  const meta=el("div","meta");meta.appendChild(el("span","","Movie: "+(movies[String(c.movie_id)]||c.movie_id||"Unknown")));meta.appendChild(el("span","","Date: "+dateText(c.created_at)));card.appendChild(meta);
  const actions=el("div","actions"),btn=el("button","delete-btn","🗑 Delete Comment");btn.type="button";btn.addEventListener("click",async()=>{
   if(!confirm("Kya aap is comment ko permanently delete karna chahte hain?"))return;
   btn.disabled=true;btn.textContent="Deleting...";
   try{const {data,error}=await supabase.from("comments").delete().eq("id",c.id).select("id");if(error)throw error;if(!data?.length)throw new Error("Comment delete nahi hua. Supabase comments table ki DELETE RLS policy check karein.");showStatus("Comment deleted successfully.");await loadComments()}
   catch(e){btn.disabled=false;btn.textContent="🗑 Delete Comment";showStatus("Delete failed: "+e.message);alert("Comment delete nahi hua: "+e.message)}
  });actions.appendChild(btn);card.appendChild(actions);list.appendChild(card)
 })
}
loadComments();
