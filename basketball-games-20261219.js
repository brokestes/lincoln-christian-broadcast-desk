(function(){"use strict";
var f=window.LincolnBasketball&&window.LincolnBasketball.forSport("girls-basketball");
if(!f||!f.team||!f.players)return;
var fields=["pts","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","ast","turnovers","steals","blocks","charges"];
var rows=[["0","Ivey Wheeler",11,3,12,1,6,4,4,6,1,1,5,0,0,0],["2","Leah Moore",3,1,2,1,1,0,0,2,0,0,2,3,0,1],["4","Azariah Woodruff",23,7,11,0,1,9,10,4,2,2,5,0,0,0],["33","Hayleigh Michalec",5,1,3,0,0,3,4,5,2,2,2,1,0,0],["25","Jayla Albert",3,1,6,0,1,1,2,5,2,0,2,0,0,0],["1","Lauren Still",1,0,2,0,2,1,2,2,1,0,0,1,0,0],["5","Reese Nelson",2,1,2,0,1,0,0,2,1,0,1,0,0,0]];
var total={"pf":48,"pa":55,"fgm":14,"fga":38,"threeM":2,"threeA":12,"ftm":18,"fta":22,"reb":28,"oreb":10,"dreb":18,"ast":5,"turnovers":17,"steals":5,"blocks":0,"charges":1};
function avg(n,d){return Math.round(n/d*10)/10} function pct(n,d){return d?(100*n/d).toFixed(1)+"%":"—"}
function averages(t,n){return {ppg:avg(t.pf,n),papg:avg(t.pa,n),fgPct:pct(t.fgm,t.fga),threePct:pct(t.threeM,t.threeA),ftPct:pct(t.ftm,t.fta),reb:avg(t.reb,n),ast:avg(t.ast,n),turnovers:avg(t.turnovers,n),steals:avg(t.steals,n),blocks:avg(t.blocks,n),charges:avg(t.charges,n)}}
function addGame(label,warning,rows,total){
if(f.gameBreakdowns.some(function(g){return g.label===label;}))return;
var players=rows.map(function(row){var p={number:row[0],name:row[1],gp:1};fields.forEach(function(k,i){p[k]=row[i+2]});p.ppg=p.pts;p.fgPct=pct(p.fgm,p.fga);p.threePct=pct(p.threeM,p.threeA);p.ftPct=pct(p.ftm,p.fta);return p;});
if(players.reduce(function(s,p){return s+p.pts},0)!==total.pf)throw Error("Player points do not match film total");
Object.keys(total).forEach(function(k){f.team.totals[k]=(f.team.totals[k]||0)+total[k]});f.games++;f.team.averages=averages(f.team.totals,f.games);
players.forEach(function(p){var old=f.players.find(function(q){return q.name.toLowerCase()===p.name.toLowerCase()});if(!old){old={name:p.name,number:p.number,gp:0};fields.forEach(function(k){old[k]=0});f.players.push(old)}if(p.number)old.number=p.number;old.gp++;fields.forEach(function(k){if(p[k]!=null)old[k]=(old[k]||0)+p[k]});old.ppg=avg(old.pts,old.gp);old.fgPct=pct(old.fgm,old.fga);old.threePct=pct(old.threeM,old.threeA);old.ftPct=pct(old.ftm,old.fta)});
f.gameBreakdowns.push({label:label,warning:warning,team:{totals:total,averages:averages(total,1)},players:players});
}
addGame("Dec 17 · Sequoyah Tahlequah · L 48–55","Hudl flags unidentified athletes. Tagged player points reconcile to 48; other team events may be unattributed.",rows,total);
addGame("Dec 18 · Dale · W 62–38","Hudl · Dec. 23. Eight players account for all 62 points. Hudl lists 39 rebounds, 37 credited to players. Dale shot 15/64 from the field and 4/32 from three.",[
  ["0","Ivey Wheeler",9,4,9,1,6,0,0,4,0,9,4,1,0,0],
  ["2","Leah Moore",8,3,7,2,5,0,0,4,1,1,3,1,0,0],
  ["25","Jayla Albert",17,8,12,1,3,0,1,5,2,2,4,1,0,0],
  ["33","Hayleigh Michalec",1,0,1,0,0,1,2,10,1,0,4,0,0,0],
  ["4","Azariah Woodruff",20,7,12,4,6,2,2,8,2,4,0,0,0,0],
  ["1","Lauren Still",7,2,2,1,1,2,2,4,0,1,0,0,0,0],
  ["5","Reese Nelson",0,0,5,0,4,0,0,1,1,0,0,1,0,0],
  ["20","Emery Wheeler",0,0,0,0,0,0,0,1,0,0,0,0,0,0]
],{"pf":62,"pa":38,"fgm":24,"fga":48,"threeM":9,"threeA":25,"ftm":5,"fta":7,"reb":39,"oreb":7,"dreb":32,"ast":17,"turnovers":15,"steals":4,"blocks":0,"charges":0});
var tps="TPS official game book · checked Dec. 31. Hudl report pending. Team events include unassigned rebounds and turnovers. Charges unavailable.";
addGame("Dec 28 · Bixby · L 50–58","Hudl box score verified Dec. 31. Lincoln scored 19 in the fourth quarter. Eight player lines reconcile to 50.",[
["0","Ivey Wheeler",2,0,8,0,6,2,2,1,0,1,3,5,0,0],
["1","Lauren Still",0,0,1,0,0,0,0,2,1,1,0,0,0,0],
["2","Leah Moore",0,0,3,0,2,0,0,0,0,1,1,0,0,0],
["4","Azariah Woodruff",20,7,15,3,8,3,4,4,0,1,1,2,0,0],
["5","Reese Nelson",0,0,0,0,0,0,0,0,0,0,0,0,0,0],
["12","Niya Willoby",8,3,8,0,2,2,2,7,2,1,3,0,1,0],
["25","Jayla Albert",10,3,6,0,0,4,5,5,2,2,2,0,0,0],
["33","Hayleigh Michalec",10,4,5,0,0,2,2,2,1,0,0,0,1,0]
],{pf:50,pa:58,fgm:17,fga:46,threeM:3,threeA:18,ftm:13,fta:15,reb:23,oreb:6,dreb:17,ast:7,turnovers:10,steals:7,blocks:2,charges:0});
addGame("Dec 29 · Pawhuska · L 59–65",tps,[
["0","Ivey Wheeler",7,2,9,1,7,2,2,2,0,3,5,0,0],
["4","Azariah Woodruff",13,5,15,1,6,2,2,5,0,1,5,1,0],
["12","Niya Willoby",7,2,6,0,2,3,3,8,2,5,2,2,0],
["25","Jayla Albert",17,8,12,0,1,1,1,11,7,1,3,1,0],
["33","Hayleigh Michalec",10,4,6,0,0,2,2,8,4,0,5,0,1],
["2","Leah Moore",2,1,2,0,0,0,0,0,0,1,1,2,0],
["1","Lauren Still",0,0,1,0,1,0,0,3,0,1,0,0,0],
["5","Reese Nelson",3,1,3,1,3,0,0,1,0,0,0,0,0]
],{pf:59,pa:65,fgm:23,fga:54,threeM:3,threeA:20,ftm:10,fta:10,reb:41,oreb:14,dreb:27,ast:12,turnovers:22,steals:6,blocks:1});
addGame("Dec 30 · Carl Albert · L 52–54",tps,[
["0","Ivey Wheeler",7,3,9,1,4,0,0,3,0,5,2,2,0],
["2","Leah Moore",2,1,3,0,2,0,0,0,0,2,0,1,0],
["4","Azariah Woodruff",25,8,14,0,1,9,11,5,2,0,4,2,0],
["12","Niya Willoby",10,5,10,0,1,0,1,3,2,2,3,3,0],
["25","Jayla Albert",4,1,7,0,1,2,2,6,2,2,4,5,0],
["5","Reese Nelson",0,0,1,0,1,0,0,1,0,0,1,1,0],
["33","Hayleigh Michalec",2,1,2,0,0,0,0,4,0,0,2,1,0],
["1","Lauren Still",0,0,0,0,0,0,0,2,1,0,2,1,0],
["20","Emery Wheeler",2,1,1,0,0,0,0,0,0,0,1,1,0]
],{pf:52,pa:54,fgm:20,fga:47,threeM:1,threeA:10,ftm:11,fta:14,reb:30,oreb:11,dreb:19,ast:11,turnovers:20,steals:17,blocks:0});
f.gameBreakdowns.filter(function(g){return g.warning===tps;}).forEach(function(g){
 g.book=true;delete g.team.averages.charges;
});
f.coverage="8 Hudl + 2 TPS";
f.sourceName="5–5 through Dec. 30 · 614–462. Eight Hudl games through Bixby (503–343), including Dale JV once. TPS official game books for Pawhuska and Carl Albert. Team totals include unassigned events. Charges through Dec. 28 only.";
delete f.team.averages.charges;
f.checkedAt="2026-12-31T08:52:00-06:00";

}());
(function(){"use strict";
var f=window.LincolnBasketball&&window.LincolnBasketball.forSport("boys-basketball");
if(!f||!f.team||!f.players||f.gameBreakdowns.some(function(g){return /Dec 18.*Dale/.test(g.label);}))return;
var fields=["pts","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","ast","turnovers","steals","blocks","charges"];
var rows=[["","James Turpin",0,0,0,0,0,0,0,1,0,0,1,0,0,0],["1","Karson Warehime",4,2,2,0,0,0,0,2,1,2,3,0,0,0],["11","Luke Robbins",4,2,2,0,0,0,0,4,1,0,1,0,0,0],["","Lawson Torres",0,0,2,0,2,0,0,1,0,1,1,0,0,0],["33","Christian Katsis",0,0,1,0,1,0,0,3,2,1,3,2,0,0],["21","Cayden Mathurin",0,0,1,0,1,0,0,0,0,1,2,2,0,0],["15","Skyler Hipp",6,2,9,2,9,0,0,1,0,0,1,0,0,0],["2","Keller Tarp",5,2,7,1,4,0,0,1,0,1,6,1,0,0],["30","Elliot Greuel",0,0,0,0,0,0,0,0,0,0,2,0,0,0],["23","Presley Robertson",2,1,6,0,3,0,0,5,1,1,2,0,0,0],["10","Bennett Wilson",6,2,6,1,5,1,1,0,0,1,0,0,0,0],["","Brock Katsis",0,0,1,0,1,0,0,1,0,0,2,0,0,0],["20","William Sturdivant",2,1,4,0,1,0,0,1,1,0,1,0,0,0]];
var total={"pf":29,"pa":71,"fgm":12,"fga":41,"threeM":4,"threeA":27,"ftm":1,"fta":1,"reb":26,"oreb":6,"dreb":20,"ast":8,"turnovers":28,"steals":5,"blocks":0,"charges":0};
function avg(n,d){return Math.round(n/d*10)/10} function pct(n,d){return d?(100*n/d).toFixed(1)+"%":"—"}
function averages(t,n){return {ppg:avg(t.pf,n),papg:avg(t.pa,n),fgPct:pct(t.fgm,t.fga),threePct:pct(t.threeM,t.threeA),ftPct:pct(t.ftm,t.fta),reb:avg(t.reb,n),ast:avg(t.ast,n),turnovers:avg(t.turnovers,n),steals:avg(t.steals,n),blocks:avg(t.blocks,n),charges:avg(t.charges,n)}}
var players=rows.map(function(row){var p={number:row[0],name:row[1],gp:1};fields.forEach(function(k,i){p[k]=row[i+2]});p.ppg=p.pts;p.fgPct=pct(p.fgm,p.fga);p.threePct=pct(p.threeM,p.threeA);p.ftPct=pct(p.ftm,p.fta);return p;});
if(players.reduce(function(s,p){return s+p.pts},0)!==total.pf)throw Error("Player points do not match film total");
Object.keys(total).forEach(function(k){f.team.totals[k]=(f.team.totals[k]||0)+total[k]});f.games++;f.team.averages=averages(f.team.totals,f.games);
players.forEach(function(p){var old=f.players.find(function(q){return q.name.toLowerCase()===p.name.toLowerCase()});if(!old){old={name:p.name,number:p.number,gp:0};fields.forEach(function(k){old[k]=0});f.players.push(old)}if(p.number)old.number=p.number;old.gp++;fields.forEach(function(k){if(p[k]!=null)old[k]=(old[k]||0)+p[k]});old.ppg=avg(old.pts,old.gp);old.fgPct=pct(old.fgm,old.fga);old.threePct=pct(old.threeM,old.threeA);old.ftPct=pct(old.ftm,old.fta)});
f.gameBreakdowns.push({label:"Dec 18 · Dale · L 29–71 (Hudl film)",warning:"Hudl tagged score. Player points match 29. Team totals may include unassigned events.",team:{totals:total,averages:averages(total,1)},players:players});
f.checkedAt="2026-12-31T08:52:00-06:00";f.sourceName="Through Dec. 18, seven Hudl films. Sequoyah film 40–55 differs from OSSAA 40–56. Duncan film 41–48 vs OSSAA 41–47. Capitol Hill film 70–29 vs OSSAA 70–28.";
}());