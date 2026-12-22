// Shared by the app and the phone agent.
// Which resume to send for a job. Deedy and Awesome CV are never suggested here, because these are all online portals.
export function recommend(j,p){
  const t=(j.title||'').replace(/_/g,' ').replace(/\bEngr\b/gi,'Engineer'),mgmt=/management train|graduate management/i.test(t),plain=!/analyst|consult|manage|business|strategy|operations/i.test(t);
  // A vague title such as "Intern" counts as coding when the listing itself asks for several technical skills.
  const code=!mgmt&&(plain&&(j.skills||[]).length>=3||/software|developer|\bsde\b|\bswe\b|engineer|devops|full[- ]?stack|back[- ]?end|front[- ]?end/i.test(t)),quant=/quant|trading|algorithm/i.test(t);
  const wins=!!String(p?.achievements||'').trim()||!!p?.coding;
  if(!code&&!quant&&/analyst|consult|product manage|business|management|strategy|operations/i.test(t))return{key:'harvard',why:'This is an analyst, consulting or business style role, where a formal resume fits best.'};
  if(!code&&!quant&&j.group==='finance')return{key:'harvard',why:'This is a finance company and the role is not clearly a coding one, so the formal format is safer.'};
  if((code||quant)&&wins)return{key:'algo',why:'This is a coding role and you have contests or coding profiles to show. This template gives them their own section.'};
  return{key:'jake',why:code?'This is a coding role on an online portal. This plain single column format is the safest choice.':'This plain single column format is the safest choice for an online portal.'}}
