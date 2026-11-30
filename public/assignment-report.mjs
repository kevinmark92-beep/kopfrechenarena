export function assignmentResult(item,roundsByFinish,settingKey) {
  if(item.result) return item.result;
  if(item.settings.words) {
    const attempts=Object.values(item.wordAnswers||{});
    return {correct:attempts.filter(value=>value===true).length,attempted:attempts.length,total:item.settings.words.length};
  }
  if(item.settings.subject==="italiano") return {correct:0,attempted:0,total:item.settings.questions?.length||0};
  if(!item.finished) return null;
  const matching=(roundsByFinish.get(JSON.stringify([item.pupil,item.finished]))||[])
    .filter(round=>settingKey(round.settings)===settingKey(item.settings));
  const round=matching.find(round=>round.assignment===item.id)||
    (matching.length===1&&!matching[0].assignment?matching[0]:null);
  return round?{correct:round.first,attempted:round.total,points:round.points}:null;
}

export function assignmentGroups(assignments) {
  const groups=new Map();
  for(const item of assignments) {
    const id=item.group||item.id;
    if(!groups.has(id)) groups.set(id,{id,created:item.created,settings:item.settings,items:[]});
    groups.get(id).items.push(item);
  }
  return [...groups.values()].sort((a,b)=>b.created-a.created);
}
