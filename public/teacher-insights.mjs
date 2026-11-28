export function mathRecommendations(rounds,profiles,groupItems) {
  const suggestions=new Map();
  const byPupil=new Map();
  for(const round of rounds) {
    if(!byPupil.has(round.pupil)) byPupil.set(round.pupil,[]);
    byPupil.get(round.pupil).push(round);
  }
  for(const pupil of profiles) {
    const {groups}=groupItems(byPupil.get(pupil.id)||[]);
    for(const group of groups) {
      if(group.total<10||group.first/group.total>=.7) continue;
      const key=group.area+":"+String(group.row??"");
      const suggestion=suggestions.get(key)||{subject:"math",title:group.label,topic:group.area,rows:group.row?[group.row]:[],children:[]};
      suggestion.children.push({id:pupil.id,name:pupil.name,first:group.first,total:group.total});
      suggestions.set(key,suggestion);
    }
  }
  return [...suggestions.values()].sort((a,b)=>b.children.length-a.children.length||a.title.localeCompare(b.title,"de-CH",{numeric:true}));
}

export function vocabularyRecommendations(results,profiles,language) {
  const known=new Map(profiles.map(pupil=>[pupil.id,pupil]));
  const words=new Map(language.words.map(word=>[word.id,word]));
  const suggestions=new Map();
  for(const stats of results) {
    const word=words.get(stats.word),pupil=known.get(stats.pupil);
    if(!word||!pupil||stats.total-stats.correct<2||stats.correct/stats.total>=.75) continue;
    const suggestion=suggestions.get(word.id)||{
      subject:stats.subject,title:word.word,words:[word.id],portions:[word.portion],children:[]
    };
    suggestion.children.push({id:pupil.id,name:pupil.name,first:stats.correct,total:stats.total});
    suggestions.set(word.id,suggestion);
  }
  return [...suggestions.values()].sort((a,b)=>b.children.length-a.children.length||a.title.localeCompare(b.title));
}
