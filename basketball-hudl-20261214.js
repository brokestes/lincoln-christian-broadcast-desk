(function(){ "use strict";
var feed=window.LincolnBasketball && window.LincolnBasketball.forSport("girls-basketball");
if(!feed)return;
feed.games=3;feed.checkedAt="2026-12-14T12:00:00-06:00";feed.source="https://www.hudl.com/reports/teams/162299/stats";feed.sourceName="Hudl: Metro, Dale JV, Dale varsity and Washington; scrimmages excluded. Dale JV game classification should be confirmed. Hudl flags unidentified athletes, so player attribution may be incomplete"
feed.team={totals:{pf:196,pa:138,fgm:73,fga:156,threeM:9,threeA:34,ftm:41,fta:56,oreb:40,dreb:72,reb:112,ast:39,turnovers:49,steals:33,blocks:4,charges:3},averages:{ppg:65.3,papg:46,fgPct:"46.8%",threePct:"26.5%",ftPct:"73.2%",reb:37.3,ast:13,turnovers:16.3,steals:11,blocks:1.3,charges:1}};
feed.players=[{"number":"12","name":"Niya Willoby","gp":3,"pts":31,"ppg":10.3,"fgm":14,"fga":29,"fgPct":"48.3%","threeM":0,"threeA":1,"threePct":"0.0%","ftm":3,"fta":3,"ftPct":"100.0%","reb":13,"oreb":4,"ast":6,"turnovers":9,"steals":3,"blocks":2,"charges":0},{"number":"1","name":"Lauren Still","gp":3,"pts":8,"ppg":2.7,"fgm":4,"fga":9,"fgPct":"44.4%","threeM":0,"threeA":1,"threePct":"0.0%","ftm":0,"fta":1,"ftPct":"0.0%","reb":7,"oreb":5,"ast":5,"turnovers":4,"steals":5,"blocks":0,"charges":1},{"number":"33","name":"Hayleigh Michalec","gp":3,"pts":27,"ppg":9,"fgm":11,"fga":21,"fgPct":"52.4%","threeM":0,"threeA":0,"threePct":"—","ftm":5,"fta":10,"ftPct":"50.0%","reb":32,"oreb":16,"ast":2,"turnovers":9,"steals":2,"blocks":0,"charges":0},{"number":"5","name":"Reese Nelson","gp":3,"pts":5,"ppg":1.7,"fgm":1,"fga":8,"fgPct":"12.5%","threeM":1,"threeA":6,"threePct":"16.7%","ftm":2,"fta":4,"ftPct":"50.0%","reb":4,"oreb":2,"ast":0,"turnovers":3,"steals":3,"blocks":0,"charges":0},{"number":"4","name":"Azariah Woodruff","gp":3,"pts":48,"ppg":16,"fgm":17,"fga":38,"fgPct":"44.7%","threeM":3,"threeA":8,"threePct":"37.5%","ftm":11,"fta":15,"ftPct":"73.3%","reb":19,"oreb":5,"ast":3,"turnovers":6,"steals":7,"blocks":1,"charges":0},{"number":"0","name":"Ivey Wheeler","gp":3,"pts":30,"ppg":10,"fgm":9,"fga":23,"fgPct":"39.1%","threeM":3,"threeA":9,"threePct":"33.3%","ftm":9,"fta":11,"ftPct":"81.8%","reb":16,"oreb":1,"ast":14,"turnovers":9,"steals":2,"blocks":0,"charges":0},{"number":"2","name":"Leah Moore","gp":3,"pts":14,"ppg":4.7,"fgm":5,"fga":10,"fgPct":"50.0%","threeM":2,"threeA":4,"threePct":"50.0%","ftm":2,"fta":3,"ftPct":"66.7%","reb":4,"oreb":0,"ast":5,"turnovers":1,"steals":9,"blocks":1,"charges":2},{"number":"20","name":"Emery Wheeler","gp":2,"pts":0,"ppg":0,"fgm":0,"fga":2,"fgPct":"0.0%","threeM":0,"threeA":2,"threePct":"0.0%","ftm":0,"fta":0,"ftPct":"—","reb":1,"oreb":1,"ast":0,"turnovers":1,"steals":0,"blocks":0,"charges":0},{"number":"25","name":"Jayla Albert","gp":2,"pts":31,"ppg":15.5,"fgm":11,"fga":14,"fgPct":"78.6%","threeM":0,"threeA":2,"threePct":"0.0%","ftm":9,"fta":9,"ftPct":"100.0%","reb":9,"oreb":3,"ast":4,"turnovers":5,"steals":2,"blocks":0,"charges":0},{"number":"10","name":"Sam Lofstrom","gp":1,"pts":2,"ppg":2,"fgm":1,"fga":2,"fgPct":"50.0%","threeM":0,"threeA":1,"threePct":"0.0%","ftm":0,"fta":0,"ftPct":"—","reb":1,"oreb":1,"ast":0,"turnovers":0,"steals":0,"blocks":0,"charges":0}];

/* Hudl's second Dale entry is mislabeled 75–43; its tagged score is 96–17,
   matching Skordle's Dec. 10 Dale JV result. Keep both separate. */
feed.games=4;
feed.roster=feed.roster.filter(function(p){return p.name.toLowerCase()!=="laine dooley";});
var jvTeam={pf:96,pa:17,fgm:41,fga:84,threeM:8,threeA:24,ftm:6,fta:9,oreb:19,dreb:15,reb:34,ast:27,turnovers:8,steals:32,blocks:2,charges:1};
Object.keys(jvTeam).forEach(function(k){feed.team.totals[k]=(feed.team.totals[k]||0)+jvTeam[k];});
var t=feed.team.totals, a=feed.team.averages;
function avg(n,den){return Math.round(n/den*10)/10;}
function pct(made,attempted){return attempted ? (100*made/attempted).toFixed(1)+"%" : "—";}
a.ppg=avg(t.pf,4);a.papg=avg(t.pa,4);
a.fgPct=pct(t.fgm,t.fga);a.threePct=pct(t.threeM,t.threeA);a.ftPct=pct(t.ftm,t.fta);
["reb","ast","turnovers","steals","blocks","charges"].forEach(function(k){a[k]=avg(t[k],4);});
/* name, jersey, points, FGM, FGA, 3PM, 3PA, FTM, FTA, REB, OREB, AST, TO, STL, BLK, CHG */
var jv=[
["Sam Lofstrom","10",3,1,3,1,1,0,0,3,3,4,0,3,0,0],
["Niya Willoby","12",15,6,7,2,2,1,2,0,0,3,0,2,1,0],
["Layne Lovelle","23",6,3,9,0,1,0,0,4,3,1,0,3,0,0],
["Lauren Still","1",8,4,7,0,2,0,0,3,1,4,4,5,0,1],
["Hayleigh Michalec","33",10,3,9,0,0,4,6,7,5,3,1,1,0,0],
["Reese Nelson","5",13,5,17,3,8,0,0,2,0,3,1,4,0,0],
["Emery Wheeler","20",8,4,7,0,2,0,0,6,4,1,1,2,0,0],
["Azariah Woodruff","4",17,8,11,0,2,1,1,0,0,2,0,4,0,0],
["Ivey Wheeler","0",14,6,12,2,5,0,0,4,1,4,1,2,0,0],
["Leah Moore","2",2,1,2,0,1,0,0,2,0,2,0,6,1,0]
];
var fields=["pts","fgm","fga","threeM","threeA","ftm","fta","reb","oreb","ast","turnovers","steals","blocks","charges"];
jv.forEach(function(row){
 var p=feed.players.find(function(player){return player.name===row[0];});
 if(!p){p={name:row[0],number:row[1],gp:0};fields.forEach(function(k){p[k]=0;});feed.players.push(p);}
 p.gp+=1;fields.forEach(function(k,i){p[k]=(p[k]||0)+row[i+2];});
 p.ppg=avg(p.pts,p.gp);p.fgPct=pct(p.fgm,p.fga);p.threePct=pct(p.threeM,p.threeA);p.ftPct=pct(p.ftm,p.fta);
});
}());