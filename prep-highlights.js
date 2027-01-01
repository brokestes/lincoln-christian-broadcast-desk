(function () {
  'use strict';
  var data = window.BROADCAST_DATA || {}, history = window.SCHOOL_HISTORY || {};
  var recap = 'https://lcssports.com/news/2026/10/5/football-no-1-lincoln-dominates-at-victory-in-62-6-road-district-win.aspx';
  var preview = 'https://lcssports.com/news/2026/10/2/football-week-5-preview-top-ranked-bulldogs-back-on-road-to-face-rival-victory.aspx';
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];}); }
  function entry(text,url,date,label) { return {text:text,url:url,date:date,label:label||'Source'}; }
  function table(name) { return (data.stats || []).find(function(t){return t.title === name;}); }
  function value(t,r,key) { return t && r ? r[t.headers.indexOf(key)] : ''; }
  function total(name,key) { var t=table(name);return value(t,t && t.total,key); }
  function leader(name,key) {
    var t=table(name);if(!t)return null;
    return t.rows.filter(function(r){var v=value(t,r,key);return v!=='' && Number.isFinite(Number(v));}).slice().sort(function(a,b){return Number(value(t,b,key))-Number(value(t,a,key));})[0] || null;
  }
  function statFact(name,key,description) {
    var t=table(name),r=leader(name,key);if(!r)return null;
    return entry('#'+value(t,r,'#')+' '+value(t,r,'Athlete Name')+' — '+description(t,r)+'.',data.statsSource,'Through five games · updated Oct. 3, 2026','MaxPreps');
  }
  function titleFact(name,sport) {
    var school=(history.schools || {})[name];if(!school || school.status==='not-listed')return null;
    var label={football:'FOOTBALL','boys-basketball':'BASKETBALL (BOYS)','girls-basketball':'BASKETBALL (GIRLS)'}[sport];
    var titles=(school.titles || []).find(function(r){return r[0]===label;});
    return titles ? entry('State championship years: '+titles[1]+'.',school.titlesSource,'Archive checked Oct. 8, 2026','History archive') : null;
  }
  function facts(sport,game) {
    var result={lincolnStory:[],opponentStory:[],keys:[]};if(!game)return result;
    var opponent=game.id==='fb-sequoyah' && game.opponent==='Sequoyah'?'Sequoyah Tahlequah':game.opponent;
    result.lincolnStory.push(titleFact('Lincoln Christian',sport));
    result.opponentStory.push(titleFact(opponent,sport));
    var school=(history.schools || {})[opponent];
    var qualifier=school && (school.qualifiers || []).find(function(r){return r[0]==={football:'FOOTBALL','boys-basketball':'BASKETBALL (BOYS)','girls-basketball':'BASKETBALL (GIRLS)'}[sport];});
    if(qualifier)result.opponentStory.push(entry('Latest archived '+(sport==='football'?'playoff':'state-tournament')+' season: '+qualifier[1].split(',')[0]+'. Archive coverage, not a prediction.',school.qualifiersSource,'Checked Oct. 8, 2026','History archive'));
    // This football snapshot is usable only after its five source games, in this season.
    var dynamic=window.LincolnWeekly && window.LincolnWeekly.has(sport,game);
    if(dynamic){var weekly=window.LincolnWeekly.facts(sport,game);Object.keys(result).forEach(function(k){result[k]=result[k].concat(weekly[k]||[]);});}
    if(!dynamic && sport==='football' && game.date>='2026-10-09' && game.date<='2026-11-06') {
      var pass=total('Passing','Y/G'),rush=total('Rushing','Y/G'),yards=total('Total Yards','Y/G');
      if(pass && rush && yards)result.keys.push(entry('OFFENSE · '+yards+' yards/game: '+rush+' rushing and '+pass+' passing. Published five-game season totals.',data.statsSource,'Updated Oct. 3, 2026','MaxPreps'));
      result.keys.push(statFact('Passing','Yds',function(t,r){return value(t,r,'Yds')+' passing yards, '+value(t,r,'TD')+' TD, '+value(t,r,'Int')+' INT';}));
      result.keys.push(statFact('Rushing','Yds',function(t,r){return value(t,r,'Yds')+' rushing yards, '+value(t,r,'TD')+' TD, '+value(t,r,'Avg')+' yards/carry';}));
      result.keys.push(statFact('Receiving','Yds',function(t,r){return value(t,r,'Rec')+' catches, '+value(t,r,'Yds')+' yards, '+value(t,r,'TD')+' TD';}));
      result.keys.push(statFact('Tackles','Tot Tckls',function(t,r){return 'DEFENSE · '+value(t,r,'Tot Tckls')+' total tackles'+(value(t,r,'TFL')?', '+value(t,r,'TFL')+' TFL':'');}));
      result.keys.push(statFact('Sacks','Sacks',function(t,r){return value(t,r,'Sacks')+' sacks';}));
      var interceptions=total('Defensive Statistics','Int'),recoveries=total('Defensive Statistics','Fmb Rec');
      if(interceptions && recoveries)result.keys.push(entry('DEFENSE · MaxPreps lists '+interceptions+' interceptions and '+recoveries+' fumble recoveries. Lincoln’s Oct. 5 recap reports 10 takeaways; source totals differ.',data.statsSource,'Five-game snapshot · compare official recap','MaxPreps'));
      result.lincolnStory.push(entry('Coaching context: Jerry Ricke is head coach; Jeff Comfort is defensive coordinator.',preview,'Official preview · Oct. 2, 2026','Lincoln athletics'));
    }
    if(sport==='football' && game.id==='fb-heavener' && game.opponent==='Heavener' && game.date==='2026-10-09') {
      result.lincolnStory.push(entry('STREAK WATCH · Official Oct. 2 preview: 51 consecutive district wins and nine straight district titles before Victory. That district win makes 52 consecutive wins entering Heavener (calculated from those sources).',preview,'Oct. 2 preview + Oct. 5 recap','Lincoln athletics'));
      result.lincolnStory.push(entry('RECENT FORM · Against Victory, Lincoln totaled 502 yards on 36 plays and allowed 101 yards. Ronan Jones returned a kickoff 88 yards for a touchdown.',recap,'Official recap · Oct. 5, 2026','Lincoln athletics'));
      result.opponentStory.push(entry('Head coach: Jeff Broyles. Listed assistants: Matt Adams, Jody Clubb and Nathan Janway. Career record/tenure not independently verified.',(data.opponents.Heavener || {}).source,'Roster checked Oct. 8, 2026','MaxPreps staff'));
      result.keys.push(entry('LAST GAME · Victory converted 1 of 10 third downs; Lincoln forced eight punts in 11 possessions. The official recap reports 10 takeaways through five games.',recap,'Oct. 2 game · reported Oct. 5, 2026','Lincoln athletics'));
      result.keys.push(entry('VERIFY BEFORE AIR · Victory final is 62–6 in the official headline/live feed but 61–6 in MaxPreps and the recap text. The older sheet’s Monsey #54 / Peterson #5 differ from the current official roster’s #3 / #0. Confirm final score and game-day jerseys.',recap,'Source conflicts · checked Oct. 9, 2026','Official recap'));
      result.keys.push(entry('First-ever meeting, coaching career records, eight straight semifinals and the sheet’s home-record claim are not confirmed here. Do not announce these as verified facts.',preview,'Older-sheet claims not carried forward','Published context'));
    }
    if(sport==='football') {
      var info=(data.opponents || {})[game.opponent];
      (info && info.players || []).filter(function(p){return p.referenceHighlight;}).forEach(function(p){
        var fact=(p.facts || []).find(function(f){return /touchdown|interception/i.test(f.text);}) || (p.facts || []).find(function(f){return /basketball|individual/i.test(f.text);});
        if(fact)result.opponentStory.push(entry('#'+p.number+' '+p.name+' — '+fact.text,fact.url,fact.date,'Player background'));
      });
    }
    if ((sport==='girls-basketball'||sport==='boys-basketball') && game.date==='2026-12-08' && /metro christian/i.test(game.opponent||'')) {
      var girls=sport==='girls-basketball';
      result.keys.push(entry('DEC. 8 AT METRO · '+(girls?'Girls 6:00 PM':'Boys 7:30 PM')+' Central; confirm game-day details. Lincoln is the visiting team.',girls?'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=181239':'https://www.ossaarankings.com/default.aspx?sel=teamschedule&t=181238','Current 2026–27 listing · checked Dec. 6, 2026','OSSAA Rankings'));
      result.opponentStory.push(entry(girls?'ROSTER GAP · MaxPreps lists no 2026–27 Metro girls roster. Do not reuse last season’s player list; confirm with the school.':'METRO BOYS ROSTER · MaxPreps publishes 16 names with some measurements; follow the source for the full roster and confirm game-day uniforms.','https://www.maxpreps.com/ok/tulsa/metro-christian-patriots/basketball/'+(girls?'girls/roster/':'roster/print/'),'2026–27 roster checked Dec. 6, 2026','MaxPreps roster'));
      result.opponentStory.push(entry('OPPONENT SCHEDULE · Metro’s published '+(girls?'girls':'boys')+' season schedule and posted results are available at the source; check for late updates.','https://www.maxpreps.com/ok/tulsa/metro-christian-patriots/basketball/'+(girls?'girls/schedule/':'schedule/'),'2026–27 schedule checked Dec. 6, 2026','MaxPreps schedule'));
      result.keys.push(entry('STATS STATUS · Current-season Lincoln Hudl totals and averages could not be checked because the authorized Hudl session requires sign-in. Opponent current-season totals are not verified here; missing stats are not zero.',girls?'https://www.hudl.com/reports/teams/162299/stats':'https://www.hudl.com/reports/teams/14289/stats','Hudl sign-in required at last access check · Dec. 1, 2026','Hudl report'));
      if(girls) {
        var lcs='https://lcssports.com/news/2026/4/29/girls-basketball-after-back-to-back-titles-postseason-honors-roll-in-for-bulldog-girls.aspx';
        result.lincolnStory.push(entry('PROGRAM · Coach Melody Stewart’s Bulldogs went 29–2 and won a second consecutive Class 4A title in 2025–26.',lcs,'Official season recap · Apr. 29, 2026','Lincoln athletics'));
        result.lincolnStory.push(entry('RETURNING PRODUCTION · 2025–26: Azariah Woodruff averaged 9.1 points, Jayla Albert 8.1, Niya Willoby 7.2 and Ivey Wheeler 4.1. Prior-season averages, not 2026–27 stats.',lcs,'2025–26 season recap','Lincoln athletics'));
        result.lincolnStory.push(entry('NEW ROLES · Graduated seniors Maddi Stewart (13.9 PPG), Alexis Leyva (9.6 PPG, 4.9 APG) and Kayli Atkinson (6.6 PPG) helped lead the title run. Who fills their scoring and leadership roles?',lcs,'2025–26 season recap','Lincoln athletics'));
        result.opponentStory.push(entry('COACHING · Rachel Skalnik was listed as Metro’s girls coach on its 2025–26 OSSAA team page; confirm current coach before air.','https://www.ossaarankings.com/Default.aspx?sel=ssch&t=169029','2025–26 listing','OSSAA Rankings'));
      } else {
        result.lincolnStory.push(entry('COACHING · Jonathan Hopkins is listed as Lincoln’s boys head coach for 2026–27.','https://www.ossaarankings.com/default.aspx?sel=teamschedule&t=181238','2026–27 listing','OSSAA Rankings'));
        result.opponentStory.push(entry('METRO FORM · Coach Bryon Flam’s Patriots are listed 2–0 after wins over Locust Grove 71–42 and Kiefer 81–53. Verify any late changes before air.','https://ossaarankings.com/default.aspx?op=t&p=1&sel=teamschedule&t=181832','Through Dec. 5, 2026','OSSAA Rankings'));
        result.keys.push(entry('LAST SEASON · Lincoln beat Metro 60–44 on Dec. 9, 2025, according to Lincoln athletics.','https://lcssports.com/sports/boys-basketball/schedule/2026-27?grid=true','2025–26 result','Lincoln athletics'));
        result.keys.push(entry('MATCHUP WATCH · Metro has scored 152 points across its first two posted games. Watch whether Lincoln can slow its early pace; scoring totals alone do not establish playing style.','https://ossaarankings.com/default.aspx?op=t&p=1&sel=teamschedule&t=181832','Through Dec. 5, 2026','OSSAA Rankings'));
      }
      if(girls)result.opponentStory.push(entry('2025–26 CONTEXT · OSSAA Rankings lists Metro’s prior-season girls record as 22–10, including losses to Lincoln 93–16 and 66–37. These are last season’s results, not current form.','https://www.ossaarankings.com/Default.aspx?sel=ssch&t=169029','Prior season 2025–26 · checked Dec. 6, 2026','OSSAA Rankings'));
    }
    if ((sport==='girls-basketball'||sport==='boys-basketball') && game.date==='2026-12-15' && /collinsville/i.test(game.opponent||'')) {
      var cg=sport==='girls-basketball';
      result.keys.push(entry('TUESDAY AT LINCOLN · '+(cg?'Girls 6:00 PM':'Boys 7:30 PM')+' Central. Confirm tip time with the school; one girls listing says 6:15.','https://ossaarankings.com/Default.aspx?sel=teamschedule&t='+(cg?'181239':'181238'),'Dec. 15, 2026 · home','OSSAA Rankings'));
      result.lincolnStory.push(entry(cg?'RECENT FINALS · Lincoln beat Metro 70–27 on Dec. 8, beat Dale JV 96–17 on Dec. 10, beat Dale 75–43 on Dec. 11, then lost 68–51 to Washington on Dec. 12. Lincoln entered the Collinsville game 3–1.':'RECENT FINALS · Lincoln lost at Metro 76–43, lost to Duncan 48–41, beat Capitol Hill 70–29 and lost to Henrietta, Texas 62–53. Four posted finals: 1–3.','https://www.maxpreps.com/ok/tulsa/lincoln-christian-bulldogs/basketball/'+(cg?'girls/':'')+'schedule/','Through Dec. 12 · Hudl score reference','Published results'));
      result.opponentStory.push(entry(cg?'COLLINSVILLE · Coach Kailan DeCamp’s Cardinals are listed 5–1. Fort Gibson reports beating them 51–45 in the Dec. 12 Inola tournament.':'COLLINSVILLE · Coach Todd Anderson’s Cardinals are listed 4–0 in OSSAA Rankings; verify any newly posted finals before air.','https://ossaarankings.com/Default.aspx?sel=teamschedule&t='+(cg?'178159':'178158'),'2026–27 · checked Dec. 14','OSSAA Rankings'));
      result.keys.push(entry(cg?'MATCHUP WATCH · How does Lincoln respond after allowing 68 to Washington? Collinsville scored 45 against Fort Gibson after opening 5–0. These results do not establish either team’s tempo or defensive scheme.':'MATCHUP WATCH · Lincoln scored 70 against Capitol Hill, but 43 or fewer in its two other Oklahoma games. Watch ball security and shot quality against unbeaten Collinsville; team totals alone do not establish a defensive style.',cg?'https://www.maxpreps.com/news/JV4iAnSHxk2TOOK9pUp2oA/basketball-recap-lincoln-christians-undefeated-season-over-after-three-games.htm':'https://www.maxpreps.com/ok/basketball/scores/?date=12%2F11%2F2026','Analysis based on published results','Game results'));
      result.keys.push(entry('STAT STATUS · Pregame sample through Dec. 12 excludes scrimmages. See Stats for updated season totals.',cg?'https://www.hudl.com/reports/teams/162299/stats':'https://www.hudl.com/reports/teams/14289/stats','Hudl reports · through Dec. 12','Hudl'));
    }

    var scout=window.basketballScout && window.basketballScout(sport,game);
    if(scout){
      var girls=sport==='girls-basketball', checked='Checked '+(scout.checked||'Dec. 19, 2026'), hudl='https://www.hudl.com/reports/teams/'+(girls?'162299':'14289')+'/stats';
      var currentCheck=scout.resultsChecked?'Checked '+scout.resultsChecked:checked;
      if(scout.bracket)result.keys.unshift(entry(scout.bracket,scout.bracketURL,currentCheck,'Tulsa Public Schools bracket'));
      result.keys.unshift(entry(scout.schedule,scout.scheduleURL,currentCheck,'Schedule'));
      if(scout.pollNote){
        result.lincolnStory.push(entry(scout.pollNote,'https://www.ossaarankings.com/default.aspx?sel=rankings&spGK=Basketball'+(girls?'Girls':'Boys')+'&sp=Basketball&g='+(girls?'Girls':'Boys+')+'&y=27','Dec. 21, 2026','OSSAA'));
        if(scout.name==='Bixby')result.opponentStory.push(entry('Lincoln’s schedule lists Bixby at No. 5 in 6A. The ranking date is not shown.','https://ossaarankings.com/Default.aspx?sel=teamschedule&t=181239',currentCheck,'OSSAA schedule'));
      }
      result.opponentStory.unshift(entry(scout.summaryText+'. '+(scout.caveat||''),scout.url,'Through '+(scout.through||'Dec. 15')+' · Checked '+(scout.resultsChecked||scout.checked||'Dec. 17, 2026'),'OSSAA'));
      result.opponentStory.push(entry(scout.note,scout.source,checked,scout.rosterSource&&!scout.rows?'MaxPreps roster check':scout.statSourceName?'MaxPreps season stats':(scout.rows?'Hudl sample':'OSSAA')));
      if(scout.name==='Bixby' && scout.seasonPlayers) result.opponentStory.push(entry('MaxPreps season leaders through nine games: Kourtney Wright 191 points (21.2 per game), Kerrington Campbell 112 (12.4), Avery Iliff 46 (5.1), Hallie Jewell 40 (4.4).',scout.statURL,checked,'MaxPreps scoring leaders'));
      if(girls&&game.date>='2026-12-28'){
        result.lincolnStory.unshift(entry('Lincoln finished eighth at the TOC. Bixby won 58–50, Pawhuska 65–59 and Carl Albert 54–52. Lincoln is 5–5, scoring 61.4 and allowing 46.2 per game. Dec. 10 vs Dale JV counts once.','https://ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=181239','Dec. 31, 2026','OSSAA · TPS box scores'));
        result.lincolnStory.push(entry('Woodruff scored 25 against Carl Albert. Albert had 17 points and 11 rebounds against Pawhuska. Lincoln made 7 of 48 threes over three tournament games.','https://ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=181239','Dec. 31, 2026','Hudl Bixby and TPS game books · OSSAA finals'));
      }else{
      result.lincolnStory.unshift(entry(girls?'Lincoln lost 55–48 to Sequoyah on Dec. 17, with 23 points from Azariah Woodruff in Hudl. Lincoln beat Dale 62–38 on Dec. 18. Woodruff scored 20, Jayla Albert added 17 and Ivey Wheeler had nine assists. Lincoln averages 64.7 points through seven varsity games.':'Lincoln lost 71–29 to Dale on Dec. 18, per Hudl and Dale OSSAA. Hudl tags the prior Sequoyah game 40–55 while Sequoyah OSSAA lists 40–56. The seven-game Hudl sample averages 46.9 points.',hudl,'Checked Dec. 23, 2026','Lincoln Hudl'));
      if(scout.checked)result.lincolnStory.push(entry(girls?'Lincoln is 5–2, outscoring opponents 453–285 through Dec. 18. That includes the 96–17 win over Dale JV on Dec. 10.':'Lincoln is 1–6. OSSAA lists Duncan 41–47, Capitol Hill 70–28 and Sequoyah 40–56. The film totals use 41–48, 70–29 and 40–55.', 'https://ossaarankings.com/PrintSchedule.aspx?sel=ts&t='+(girls?'181239':'181238'),currentCheck,'OSSAA'));
      }
      if(scout.angle){
        result.lincolnStory.push(entry(scout.lincolnKey,hudl,currentCheck,girls?'Hudl and TPS box scores':'Lincoln Hudl'));
        result.keys.push(entry(scout.angle,scout.url,currentCheck,'OSSAA results'));
        result.opponentStory.push(entry(scout.opponentHistory.text,scout.opponentHistory.source.split('; ')[0],currentCheck,'Program history'));
        if(scout.sampleLine)result.opponentStory.push(entry(scout.sampleLine,scout.source,currentCheck,'Hudl · selected games'));
        scout.playerResearch.forEach(function(p){result.opponentStory.push(entry(p.name+' · '+p.text,p.source.split('; ').slice(-1)[0],currentCheck,'Player research · see Sources'));});
        if(scout.name==='Edison Prep'){
          result.keys.push(entry(scout.headToHead.text,scout.headToHead.source,currentCheck,'MaxPreps'));
          result.opponentStory.push(entry(scout.coachResearch.text,scout.coachResearch.source,currentCheck,'2026 Winter Classic program'));
        }
      }
      if(scout.name==='Holland Hall'){
        result.opponentStory.push(entry(scout.coachResearch.text,scout.coachResearch.source,currentCheck,'Holland Hall'));
        result.keys.push(entry(scout.headToHead.text,scout.headToHead.source,currentCheck,'Lincoln athletics'));
      }
      if(scout.name==='Bixby') {
        result.opponentStory.push(entry('ON AIR · Bixby Athletics reports senior Kourtney Wright has committed to Southeast Missouri State.','https://bixbyathletics.org/news/2026-bixby-girls-basketball-presented-by-dental-care-of-bixby/','Bixby Athletics · checked Dec. 27, 2026','Bixby Athletics'));
        result.opponentStory.push(entry('ON AIR · MaxPreps credits Kerrington Campbell with 15 points, seven assists and eight steals in Bixby’s 54–43 win over Greenwood on Dec. 19.','https://www.maxpreps.com/news/7jIaD5hFlkqqj2oFxHhcgg/basketball-recap-greenwood-now-1-2-since-winning-5-straight.htm','Dec. 19 game · checked Dec. 27, 2026','MaxPreps'));
      }
      if(scout.name==='Bixby')result.keys.push(entry('Defensive glass · Lincoln grabbed 32 of 45 available defensive rebounds against Dale (71.1%). Hayleigh Michalec had nine of those 32. Watch her first contact when Bixby crashes the boards.',hudl,'Dec. 18 vs Dale · checked Dec. 23, 2026','Lincoln Hudl'));
      if(girls&&scout.angle)result.keys.push(entry(scout.key,scout.url,currentCheck,'OSSAA results and Lincoln box scores'));else if(scout.key)result.keys.push(entry(scout.key,scout.keySource||hudl,'Analysis · '+checked,scout.keySource?'MaxPreps':'Hudl'));
      if(game.date==="2026-12-17")result.opponentStory.push(entry(girls?'SEQUOYAH GIRLS · Prep Girls Hoops lists Kobey Kirk and Brenly Lamb, but this is a partial player listing, not a full game-day roster.':'SEQUOYAH BOYS · MaxPreps publishes a 16-player 2026–27 roster; confirm game-day lineup and uniform numbers.',girls?'https://prepgirlshoops.com/team/ok/sequoyah-tahlequah/':'https://www.maxpreps.com/ok/tahlequah/sequoyah-indians/basketball/roster/','Current public roster/listing checked Dec. 15, 2026',girls?'Prep Girls Hoops':'MaxPreps roster'));
      if(girls&&game.date==='2026-12-17')result.opponentStory.push(entry('Lincoln won last season’s meeting 75–39.','https://www.maxpreps.com/ok/tahlequah/sequoyah-indians/basketball/girls/','2025–26 · checked Dec. 14','MaxPreps'));
    }
    Object.keys(result).forEach(function(k){result[k]=result[k].filter(Boolean);});return result;
  }
  function markup(items,printing) {
    if(!items.length)return printing?'':'<p class="highlight-empty">No verified highlights researched for this matchup yet. Your notes remain available below.</p>';
    return '<div class="'+(printing?'print-highlights':'note-highlights')+'"><strong>RESEARCHED HIGHLIGHTS</strong>'+(!printing?'<p>Prepared for the call · prints automatically · dated research.</p>':'')+'<ul>'+items.map(function(f){var caution=/VERIFY BEFORE AIR|not confirmed here|source totals differ/i.test(f.text);return '<li'+(caution?' class="highlight-caution"':'')+'>'+esc(f.text)+'<div class="highlight-meta"><a href="'+esc(/^https:\/\//.test(f.url || '')?f.url:'#')+'" target="_blank" rel="noreferrer">'+esc(f.label)+' ↗</a><small>'+esc(f.date)+'</small></div></li>';}).join('')+'</ul></div>';
  }
  window.LincolnPrep={facts:facts,markup:markup,render:function(sport,game){var f=facts(sport,game);Object.keys(f).forEach(function(k){document.getElementById(k+'Highlights').innerHTML=markup(f[k],false);});}};
}());
