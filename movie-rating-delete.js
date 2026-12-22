import { supabase } from "./supabase.js";
const list=document.getElementById("ratingsList"),statusBox=document.getElementById("status");
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text??"");return n}
function showStatus(m){statusBox.textContent=m;statusBox.classList.add("show")}
async function loadRatings(){
 list.replaceChildren(el("div","loading","Loading movie ratings..."));
 const {data,error}=await supabase.from("movies").select("id,title,rating").order("rating",{ascending:false});
 if(error){list.replaceChildren(el("div","error","Movie ratings load nahi hui: "+error.message));return}
 const rated=(data||[]).filter(m=>Number(m.rating||0)>0);
 if(!rated.length){list.replaceChildren(el("div","empty","Kisi movie ki rating set nahi hai."));return}
 list.replaceChildren();
 rated.forEach(movie=>{
  const card=el("article","item");card.appendChild(el("h3","",movie.title||"Untitled Movie"));card.appendChild(el("p","","Current rating: "+Number(movie.rating).toFixed(1)+" / 5"));
  const meta=el("div","meta");meta.appendChild(el("span","","Movie ID: "+movie.id));card.appendChild(meta);
  const actions=el("div","actions"),btn=el("button","delete-btn","🗑 Delete Rating");btn.type="button";btn.addEventListener("click",async()=>{
   if(!confirm("Is movie ki stored rating ko 0 karke clear karna chahte hain?"))return;
   btn.disabled=true;btn.textContent="Clearing...";
   try{const {data:updated,error:updateError}=await supabase.from("movies").update({rating:0}).eq("id",movie.id).select("id");if(updateError)throw updateError;if(!updated?.length)throw new Error("Rating clear nahi hui. Supabase movies table ki UPDATE RLS policy check karein.");showStatus("Movie rating cleared successfully.");await loadRatings()}
   catch(e){btn.disabled=false;btn.textContent="🗑 Delete Rating";showStatus("Rating clear failed: "+e.message);alert("Rating clear nahi hui: "+e.message)}
  });actions.appendChild(btn);card.appendChild(actions);list.appendChild(card)
 })
}
loadRatings();
