(function () {
  "use strict";
  // Roster candidates come from the earlier Hudl list and a public Prep Girls Hoops listing. Lincoln has not yet played a verified 2026–27 game,
  // so no season totals, averages, or athlete stats are stored. This is not an official LCS roster release.
  window.LincolnBasketball = { version: 2, data: {
    "boys-basketball": {
      teamName:"Lincoln Christian", season:"2026-27", games:0, checkedAt:"2026-12-06T12:00:00-06:00",
      source:"https://www.maxpreps.com/ok/tulsa/lincoln-christian-bulldogs/basketball/roster/", sourceName:"MaxPreps roster — confirm with Lincoln",
      roster:[["0","Damyan Stokes"],["2","Keller Tarp"],["3","Levi Kruse"],["11","Kelson Brett"],["15","Skyler Hipp"],["20","Christian Katsis"],["21","Cayden Mathurin"],["23","Landon Campbell"],["30","Karson Warehime"],["44","Rain Ragland"]].map(function(p,i){return {id:"bb-mp-"+i,number:p[0],name:p[1],grade:"",position:"",source:"MaxPreps 2026–27 roster; confirm game day"};}),
      team:{totals:{},averages:{}}, players:[]
    },
    "girls-basketball": {
      teamName:"Lincoln Christian", season:"2026-27", games:0, checkedAt:"2026-11-01T18:45:00-05:00",
      source:"https://www.hudl.com/reports/teams/162299/stats", sourceName:"Hudl player list (unconfirmed roster)",
      roster:[["0","Ivey Wheeler"],["1","Lauren Still"],["3","Presli Roberts"],["4","Azariah Woodruff"],["12","Niya Willoby"],["20","Emery Wheeler"],["22","Leah Moore"],["25","Jayla Albert"],["31","Hayleigh Michalec"],["","Ellsie Holloway"],["","Emma Williams"],["","Layne Lovelle"],["","Noelle Lagow"],["5","Reese Nelson"],["","Sally Pritchard"],["","Sam Lofstrom"],["","Laine Dooley"],["","Hayden Van Valkenburg"],["","Graci Atkinson"]].map(function(p,i){return{id:"gb-hudl-"+i,number:p[0],name:p[1],grade:"",position:"",source:i >= 16 ? "Prep Girls Hoops player listing — needs Lincoln confirmation" : "Hudl player list — needs Lincoln confirmation"};}),
      team:{totals:{pf:"",pa:"",fgm:"",fga:"",fgPct:"",threeM:"",threeA:"",threePct:"",ftm:"",fta:"",ftPct:"",oreb:"",dreb:"",reb:"",ast:"",turnovers:"",steals:"",blocks:"",charges:"",fouls:""},averages:{pf:"",pa:"",fgm:"",fga:"",fgPct:"",threeM:"",threeA:"",threePct:"",ftm:"",fta:"",ftPct:"",oreb:"",dreb:"",reb:"",ast:"",turnovers:"",steals:"",blocks:"",charges:"",fouls:""}},
      players:[["0","Ivey Wheeler"],["1","Lauren Still"],["4","Azariah Woodruff"],["12","Niya Willoby"],["22","Leah Moore"],["25","Jayla Albert"],["31","Hayleigh Michalec"]].map(function(p){return{number:p[0],name:p[1]};})
    }
  }, forSport:function(sport){return this.data[sport]||null;} };
}());