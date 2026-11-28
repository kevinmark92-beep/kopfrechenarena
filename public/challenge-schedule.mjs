const dayFormat=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit"});
const dayMs=86400000;
export function localDate(now=Date.now()) {
  const parts=Object.fromEntries(dayFormat.formatToParts(now).map(({type,value})=>[type,value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function makeSchedule(state, rule, uid, now=Date.now()) {
  const today=localDate(now);
  state.schedules.push({...rule,id:uid(),from:today,active:true});
  dueAssignments(state,now);
}
export function dueAssignments(state, now=Date.now()) {
  const today=localDate(now);
  const earliest=Date.parse(today)-13*dayMs;
  const known=new Set(state.assignments.map(item=>item.id));
  const additions=[];
  let changed=false;
  for(const rule of state.schedules) {
    if(!rule.active) continue;
    const first=rule.last ? Date.parse(rule.last)+dayMs : Date.parse(rule.from);
    const last=rule.through ? Math.min(Date.parse(today),Date.parse(rule.through)) : Date.parse(today);
    if(first>last) continue;
    for(let date=Math.max(first,earliest);date<=last;date+=dayMs) {
      const utc=new Date(date);
      if(rule.repeat==="weekdays" && [0,6].includes(utc.getUTCDay())) continue;
      const key=utc.toISOString().slice(0,10);
      const settings={...rule.settings};
      if(!settings.subject) {
        settings.seed=[...rule.id+key].reduce((n,char)=>(Math.imul(31,n)+char.charCodeAt(0))>>>0,0);
      }
      for(const profile of state.profiles) {
        if(rule.ids && !rule.ids.includes(profile.id)) continue;
        const id=rule.id+":"+key+":"+profile.id;
        if(known.has(id)) continue;
        additions.push({id,group:rule.id+":"+key,pupil:profile.id,settings,created:Math.min(now,date+12*3600000),finished:null,due:key});
        known.add(id);
      }
    }
    rule.last=new Date(last).toISOString().slice(0,10);
    changed=true;
  }
  state.assignments.unshift(...additions);
  return changed;
}
