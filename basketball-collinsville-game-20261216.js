(function(){
"use strict";
// Hudl reports for Dec. 15, girls assists rechecked Dec. 20. Team totals can include unattributed events.
var fields=["pts","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","ast","turnovers","steals","blocks","charges"];
var games={
"girls-basketball":{team:[51,37,18,38,3,11,12,14,19,4,15,7,17,15,0,0],players:[
["0","Ivey Wheeler",6,2,7,0,4,2,2,1,0,0,4,2,0,0],
["2","Leah Moore",2,1,2,0,0,0,0,1,1,1,1,1,0,0],
["4","Azariah Woodruff",22,7,14,1,2,7,8,2,0,2,6,2,0,0],
["25","Jayla Albert",8,3,7,0,0,2,2,3,0,3,2,3,0,0],
["33","Hayleigh Michalec",4,2,2,0,0,0,0,5,0,0,1,2,0,0],
["1","Lauren Still",3,1,1,0,0,1,2,1,1,1,0,3,0,0],
["5","Reese Nelson",6,2,5,2,5,0,0,1,1,0,2,2,0,0],
["20","Emery Wheeler",0,0,0,0,0,0,0,1,0,0,1,0,0,0]]},
"boys-basketball":{team:[52,70,19,47,10,23,4,6,24,7,17,10,20,1,0,0],players:[
["1","Karson Warehime",2,1,4,0,1,0,0,1,1,1,3,0,0,0],
["11","Luke Robbins",0,0,1,0,0,0,0,4,0,0,2,0,0,0],
["4","Kelson Brett",5,2,2,1,1,0,0,5,0,0,3,0,0,0],
["33","Christian Katsis",4,1,3,1,2,1,2,1,1,0,1,0,0,0],
["21","Cayden Mathurin",3,1,6,1,3,0,0,3,1,1,2,0,0,0],
["15","Skyler Hipp",2,1,5,0,3,0,0,1,1,1,2,0,0,0],
["2","Keller Tarp",17,6,10,3,5,2,3,5,1,1,6,1,0,0],
["30","Elliot Greuel",0,0,0,0,0,0,0,1,0,0,0,0,0,0],
["23","Presley Robertson",0,0,3,0,0,0,0,0,0,1,0,0,0,0],
["10","Bennett Wilson",16,6,11,3,7,1,1,1,1,1,1,0,0,0],
["20","William Sturdivant",3,1,2,1,1,0,0,1,0,4,0,0,0,0]]}
};
var teamFields=["pf","pa","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","dreb","ast","turnovers","steals","blocks","charges"];
function pct(m,a){return a?(100*m/a).toFixed(1)+"%":"—";}
function avg(n,g){return Math.round(n/g*10)/10;}
function formatPlayer(p){p.ppg=avg(p.pts,p.gp);p.fgPct=pct(p.fgm,p.fga);p.threePct=pct(p.threeM,p.threeA);p.ftPct=pct(p.ftm,p.fta);return p;}
function averages(t,n){return {ppg:avg(t.pf,n),papg:avg(t.pa,n),fgPct:pct(t.fgm,t.fga),threePct:pct(t.threeM,t.threeA),ftPct:pct(t.ftm,t.fta),reb:avg(t.reb,n),ast:avg(t.ast,n),turnovers:avg(t.turnovers,n),steals:avg(t.steals,n),blocks:avg(t.blocks,n),charges:avg(t.charges,n)};}
Object.keys(games).forEach(function(sport){
 var feed=window.LincolnBasketball&&window.LincolnBasketball.forSport(sport); if(!feed || !feed.team || !feed.players)return;
 var game=games[sport], totals={}; teamFields.forEach(function(k,i){totals[k]=game.team[i];});
 var players=game.players.map(function(r){var p={number:r[0],name:r[1],gp:1};fields.forEach(function(k,i){p[k]=r[i+2];});return formatPlayer(p);});
 if(players.reduce(function(n,p){return n+p.pts;},0)!==totals.pf)throw Error("Collinsville player scoring does not match team total");
 Object.keys(totals).forEach(function(k){feed.team.totals[k]=(feed.team.totals[k]||0)+totals[k];});
 feed.games+=1;feed.team.averages=averages(feed.team.totals,feed.games);
 players.forEach(function(p){var existing=feed.players.find(function(x){return x.name.toLowerCase()===p.name.toLowerCase();});if(!existing){existing={name:p.name,number:p.number,gp:0};fields.forEach(function(k){existing[k]=0;});feed.players.push(existing);}existing.number=p.number;existing.gp+=1;fields.forEach(function(k){existing[k]=(existing[k]||0)+p[k];});formatPlayer(existing);});
 feed.gameBreakdowns=feed.gameBreakdowns||[];
 feed.gameBreakdowns.push({label:"Dec 15 · Collinsville · "+(sport==="girls-basketball"?"W 51–37":"L 52–70"),warning:"Hudl player rows reflect tagged events; team totals may include events not attributed to a player.",team:{totals:totals,averages:averages(totals,1)},players:players});
 feed.checkedAt="2026-12-17T08:19:00-06:00";
 feed.sourceName=sport==="girls-basketball"?"Through Dec. 15 vs Collinsville. Includes Dec. 10 vs Dale JV. Scrimmages excluded. Some events lack player attribution":"Through Dec. 15 vs Collinsville. Hudl film totals use Duncan 41–48 and Capitol Hill 70–29. OSSAA lists 41–47 and 70–28. Lincoln lists 41–48 and 70–28";
});
}());