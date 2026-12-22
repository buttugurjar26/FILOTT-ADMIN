import { supabase } from "./supabase.js";
const list=document.getElementById("ratingsList"),statusBox=document.getElementById("status");
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text??"");return n}
function showStatus(m){statusBox.textContent=m;statusBox.classList.add("show")}
async function loadRatings(){
 list.replaceChildren(el("div","loading","Loading movie ratings..."));
 const {data:ratings,error}=await supabase.from("movie_ratings").select("id,movie_id,user_id,rating,review,created_at").order("created_at",{ascending:false});
 if(error){list.replaceChildren(el("div","error","Movie ratings load nahi hui: "+error.message));return}
 if(!ratings?.length){list.replaceChildren(el("div","empty","No movie rating found."));return}
 const {data:movies}=await supabase.from("movies").select("id,title");
 const titleById=new Map((movies||[]).map(m=>[String(m.id),m.title||"Untitled Movie"]));
 list.replaceChildren();
 ratings.forEach(rating=>{
  const card=el("article","item");
  card.appendChild(el("h3","",titleById.get(String(rating.movie_id))||("Movie ID: "+rating.movie_id)));
  card.appendChild(el("p","","Rating: "+Number(rating.rating).toFixed(1)+" / 5"));
  if(rating.review)card.appendChild(el("p","","Review: "+rating.review));
  const meta=el("div","meta");
  meta.appendChild(el("span","","User ID: "+rating.user_id));
  meta.appendChild(el("span","","Date: "+(rating.created_at?new Date(rating.created_at).toLocaleString():"—")));
  card.appendChild(meta);
  const actions=el("div","actions"),btn=el("button","delete-btn","🗑 Delete Rating");
  btn.type="button";btn.addEventListener("click",async()=>{
   if(!confirm("Is user ki movie rating aur review delete karna chahte hain?"))return;
   btn.disabled=true;btn.textContent="Deleting...";
   try{
    const {data:deleted,error:deleteError}=await supabase.from("movie_ratings").delete().eq("id",rating.id).select("id");
    if(deleteError)throw deleteError;
    if(!deleted?.length)throw new Error("Rating delete nahi hui. Supabase movie_ratings DELETE RLS policy check karein.");
    showStatus("Movie rating deleted successfully.");await loadRatings();
   }catch(e){btn.disabled=false;btn.textContent="🗑 Delete Rating";showStatus("Rating delete failed: "+e.message);alert("Rating delete nahi hui: "+e.message)}
  });
  actions.appendChild(btn);card.appendChild(actions);list.appendChild(card);
 });
}
loadRatings();
