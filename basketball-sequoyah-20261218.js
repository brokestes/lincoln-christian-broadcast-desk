(function(){"use strict";
var f=window.LincolnBasketball&&window.LincolnBasketball.forSport("boys-basketball");
if(!f||!f.team||!f.players||f.gameBreakdowns.some(function(g){return /Dec 17.*Sequoyah/.test(g.label);}))return;
var fields=["pts","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","ast","turnovers","steals","blocks","charges"];
var rows=[
["","James Turpin",0,0,0,0,0,0,0,1,0,0,0,0,0,0],
["1","Karson Warehime",2,1,5,0,1,0,0,3,0,3,4,2,0,0],
["11","Luke Robbins",2,1,2,0,0,0,2,7,3,0,2,0,0,0],
["","Lawson Torres",0,0,1,0,0,0,0,0,0,0,0,0,0,0],
["33","Christian Katsis",3,1,2,0,0,1,2,2,0,2,3,1,0,0],
["21","Cayden Mathurin",5,2,7,0,3,1,3,1,0,2,4,3,0,0],
["15","Skyler Hipp",6,2,7,2,7,0,0,2,1,0,1,0,0,0],
["2","Keller Tarp",17,5,12,5,10,2,2,3,0,1,7,3,0,0],
["30","Elliot Greuel",0,0,0,0,0,0,0,0,0,0,0,0,0,0],
["23","Presley Robertson",0,0,1,0,1,0,0,2,1,0,3,0,0,0],
["","Brock Katsis",0,0,0,0,0,0,0,0,0,0,1,0,0,0],
["20","William Sturdivant",5,2,4,1,3,0,0,1,0,1,1,1,0,0]];
var total={pf:40,pa:55,fgm:14,fga:41,threeM:8,threeA:25,ftm:4,fta:9,reb:28,oreb:8,dreb:20,ast:9,turnovers:26,steals:10,blocks:0,charges:0};
function avg(n,d){return Math.round(n/d*10)/10} function pct(n,d){return d?(100*n/d).toFixed(1)+"%":"—"}
function averages(t,n){return {ppg:avg(t.pf,n),papg:avg(t.pa,n),fgPct:pct(t.fgm,t.fga),threePct:pct(t.threeM,t.threeA),ftPct:pct(t.ftm,t.fta),reb:avg(t.reb,n),ast:avg(t.ast,n),turnovers:avg(t.turnovers,n),steals:avg(t.steals,n),blocks:avg(t.blocks,n),charges:avg(t.charges,n)}}
var players=rows.map(function(row){var p={number:row[0],name:row[1],gp:1};fields.forEach(function(k,i){p[k]=row[i+2]});p.ppg=p.pts;p.fgPct=pct(p.fgm,p.fga);p.threePct=pct(p.threeM,p.threeA);p.ftPct=pct(p.ftm,p.fta);return p;});
if(players.reduce(function(s,p){return s+p.pts},0)!==total.pf)throw Error("Player points do not match film total");
Object.keys(total).forEach(function(k){f.team.totals[k]=(f.team.totals[k]||0)+total[k]});f.games++;f.team.averages=averages(f.team.totals,f.games);
players.forEach(function(p){var old=f.players.find(function(q){return q.name.toLowerCase()===p.name.toLowerCase()});if(!old){old={name:p.name,number:p.number,gp:0};fields.forEach(function(k){old[k]=0});f.players.push(old)}if(p.number)old.number=p.number;old.gp++;fields.forEach(function(k){old[k]=(old[k]||0)+p[k]});old.ppg=avg(old.pts,old.gp);old.fgPct=pct(old.fgm,old.fga);old.threePct=pct(old.threeM,old.threeA);old.ftPct=pct(old.ftm,old.fta)});
f.gameBreakdowns.push({label:"Dec 17 · Sequoyah Tahlequah · L 40–55 (Hudl film)",warning:"Hudl tags 40–55; Sequoyah OSSAA reports 40–56. Confirm final. Team totals may include unassigned events.",team:{totals:total,averages:averages(total,1)},players:players});
f.checkedAt="2026-12-18T08:15:00-06:00";f.sourceName="Through Dec. 17, six Hudl films. Sequoyah tagged 40–55; OSSAA reports 40–56. Duncan and Capitol Hill finals also differ between sources. Film totals may include unassigned events.";
}());