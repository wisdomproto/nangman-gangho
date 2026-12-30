// Chapter victories are cosmetic. Elapsed time is locked at lane.stop, and
// the same result screen settles the drop even if the cut is skipped.
export function chapterDefeated(g){
  return g.live&&(!g.trial||g.relay)&&!g.preview&&g.info.stage===10&&!!g.boss?.chief&&g.boss.hp<=0;
}

export function beginDefeat(g,move,drop){
  const b=g.boss,l=g.lane;
  const struck=!!move?.lethal&&move.target===b;
  const perfect=struck&&l.counteredBoss===b;
  const quiet=!!g.reducedMotion;
  const impact=quiet?.18:perfect?.93:.59;
  const cut=l.defeat={
    id:g.info.map,perfect,struck,quiet,impact,span:quiet?.86:impact+(perfect?1.4:1.11),
    dir:move?.dir??(g.hero.x<=b.x?1:-1),path:g.p.path||0,
    amount:move?.total??Number(b.label?.txt),roll:b.label?.roll,
    drop,age:0
  };
  if(perfect&&!quiet)g.sound('windup',4,.64);
  return cut;
}

export function skipDefeat(g){
  const q=g?.lane?.defeat;
  if(!q||g.state!=='clear'||q.age<.32)return false;
  g.finish=g.time;
  return true;
}

export function stepDefeat(g){
  const q=g.lane.defeat,t=g.time-g.lane.stop;
  if(!q.quiet&&q.age<q.impact&&t>=q.impact){
    g.sound(['swordEnd','shatter','rupture','swordEnd','rupture','shatter','counter','shatter','swordEnd','rupture'][q.id]);
    if(q.perfect)g.sound('impact',4,0);
  }
  if(!q.victorySound&&(t>=q.impact+.21||g.time>=g.finish)){
    g.sound('up');q.victorySound=true;
  }
  q.age=Math.min(q.span,t);
}
