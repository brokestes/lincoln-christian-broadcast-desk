(function(){"use strict";
  function renderPrint(game, data, sport, document, html, formatFullDate, sportLabels) {
    var feed=data.basketballStats || {}, team=feed.team || {}, t=team.totals || {}, a=team.averages || {};
    var checked=feed.checkedAt && new Date(feed.checkedAt);
    var checkLabel=checked && !isNaN(checked) ? ' · checked '+checked.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Chicago'}) : '';
    var names=window.LincolnHudlNames && window.LincolnHudlNames[sport];
    var roster=(data.roster || []).filter(function(p){return !names || names.indexOf(String(p.name || '').toLowerCase())>=0;}).slice();
    if(sport==='girls-basketball'){var excluded=['sam lofstrom','layne lovelle','elsie hollaway','ellsie hollaway','ellsie holloway','elsie holloway','emma williams','sally pritchard','presli roberts'];roster=roster.filter(function(p){return excluded.indexOf(String(p.name||'').toLowerCase().trim())<0;});}
    roster.sort(function(x,y){var xn=String(x.number || '').trim(),yn=String(y.number || '').trim();if(!xn&&yn)return 1;if(xn&&!yn)return -1;return (Number(xn)-Number(yn))||x.name.localeCompare(y.name);});
    (feed.players||[]).forEach(function(p){
      if(!roster.some(function(r){return r.name.toLowerCase()===p.name.toLowerCase();})&&(!names||names.indexOf(p.name.toLowerCase())>=0)&&!(sport==='girls-basketball'&&excluded.indexOf(p.name.toLowerCase().trim())>=0))roster.push(p);
    });
    var opp=/collinsville/i.test(game.opponent || '') && window.LincolnCollinsville && window.LincolnCollinsville[sport];
    if(!opp && window.basketballScout)opp=window.basketballScout(sport,game);
    var hint=document.getElementById('printPreviewHint');if(hint)hint.textContent='Team summaries, Lincoln player stats, running score, and opponent player stats.';
    var timeText=String(game.time || 'Time TBD');if(/^\d{1,2}:\d{2}$/.test(timeText)){var parts=timeText.split(':'),hour=Number(parts[0]);timeText=((hour%12)||12)+':'+parts[1]+(hour>=12?' PM':' AM');}
    function v(x){return x===undefined||x===null||x===''?'—':html(x);}
    function perGame(total,gp){return typeof total==='number' && gp ? (total/gp).toFixed(1) : '—';}
    function table(players,forLincoln){
      var rows=players.map(function(p){
        var stat=forLincoln?(feed.players||[]).find(function(x){return x.name.toLowerCase()===p.name.toLowerCase();}):p;stat=stat||{};
        function made(m,a,pct){return v(m)+'–'+v(a)+'<br>'+v(pct);}
        if(forLincoln)return '<tr><td class="bb-player-number">'+v(p.number)+'</td><td class="bb-player-name">'+v(p.name)+'</td><td class="bb-player-tally"></td><td>'+v(stat.gp)+'</td><td>'+v(stat.pts)+' / '+v(stat.ppg)+'</td><td>'+made(stat.fgm,stat.fga,stat.fgPct)+'</td><td>'+made(stat.threeM,stat.threeA,stat.threePct)+'</td><td>'+made(stat.ftm,stat.fta,stat.ftPct)+'</td><td>'+v(stat.reb)+' ('+v(stat.oreb)+' O)</td><td>'+v(stat.ast)+'</td><td>'+v(stat.turnovers)+'</td><td>'+v(stat.steals)+'</td><td>'+v(stat.blocks)+'</td><td>'+v(stat.charges)+'</td></tr>';
        return '<tr><td>'+v(p.number)+'</td><td class="bb-player-name">'+v(p.name)+'</td><td>'+v(stat.gp)+'</td><td>'+v(stat.pts)+'</td><td>'+v(stat.ppg)+'</td><td>'+v(stat.fgPct)+'</td><td>'+v(stat.threePct)+'</td><td>'+v(stat.ftPct)+'</td><td>'+v(stat.reb)+'</td><td>'+v(stat.ast)+'</td><td>'+v(stat.turnovers)+'</td><td>'+v(stat.steals)+'</td><td>'+v(stat.blocks)+'</td></tr>';
      }).join('');
      return forLincoln?'<table class="bb-print-player-stats bb-lincoln-player-stats"><thead><tr><th>#</th><th>Player</th><th>Game points tally</th><th>GP</th><th>PTS / PPG</th><th>FG / %</th><th>3PT / %</th><th>FT / %</th><th>REB</th><th>AST</th><th>TO</th><th>STL</th><th>BLK</th><th>CHG</th></tr></thead><tbody>'+rows+'</tbody></table>':'<table class="bb-print-player-stats"><thead><tr><th>#</th><th>Player</th><th>GP</th><th>PTS</th><th>PPG</th><th>FG%</th><th>3PT%</th><th>FT%</th><th>REB</th><th>AST</th><th>TO</th><th>STL</th><th>BLK</th></tr></thead><tbody>'+rows+'</tbody></table>';
    }
    var oppSummary='';
    if(opp&&opp.games&&opp.games.length){
      var scored=0,allowed=0,played=0;
      opp.games.forEach(function(g){if(typeof g[2]==='number'&&typeof g[3]==='number'){scored+=g[2];allowed+=g[3];played++;}});
      if(played)oppSummary='<b>SEASON · '+played+' REPORTED GAMES</b> &nbsp; <b>PTS</b> '+scored+' · '+(scored/played).toFixed(1)+' PPG &nbsp; <b>ALLOWED</b> '+allowed+' · '+(allowed/played).toFixed(1)+' /G';
    }
    if(opp&&opp.summaryText)oppSummary+=(oppSummary?'<br>':'')+v(opp.summaryText);
    if(opp&&opp.team)oppSummary+='<br><b>SCOUTING FILM ONLY</b> · '+v(opp.filmNote||opp.note)+'<br><b>PTS</b> '+v(opp.team.pf)+'–'+v(opp.team.pa)+' &nbsp; <b>FG</b> '+v(opp.team.fg)+' &nbsp; <b>3PT</b> '+v(opp.team.three)+' &nbsp; <b>FT</b> '+v(opp.team.ft)+' &nbsp; <b>REB</b> '+v(opp.team.reb)+' &nbsp; <b>AST</b> '+v(opp.team.ast)+' &nbsp; <b>TO</b> '+v(opp.team.to);
    if(!oppSummary)oppSummary='Season team statistics are not available from verified sources.';
    if(opp&&opp.bracket)oppSummary+='<br><b>TOC</b> '+v(opp.bracket);
    var sportHistory=window.SCHOOL_HISTORY&&window.SCHOOL_HISTORY.schools&&window.SCHOOL_HISTORY.schools[game.opponent], historyLines=[];
    var sportKey=sport==='girls-basketball'?'BASKETBALL (GIRLS)':'BASKETBALL (BOYS)';
    if(sportHistory){var titles=(sportHistory.titles||[]).find(function(r){return r[0]===sportKey;});var qualifiers=(sportHistory.qualifiers||[]).find(function(r){return r[0]===sportKey;});if(titles)historyLines.push('State titles: '+titles[1]+' (I Was At The Game, checked '+(window.SCHOOL_HISTORY.checked||'previously')+').');if(qualifiers)historyLines.push('State tournament appearances: '+qualifiers[1]+'.');}
    if(opp&&opp.opponentHistory&&opp.opponentHistory.source&&opp.opponentHistory.text)historyLines.push(opp.opponentHistory.text+' ('+opp.opponentHistory.source+').');
    if(opp&&opp.coachResearch&&opp.coachResearch.source&&opp.coachResearch.text)historyLines.push(opp.coachResearch.text+' ('+opp.coachResearch.source+').');
    if(opp&&opp.headToHead&&opp.headToHead.source&&opp.headToHead.text)historyLines.push('Head-to-head: '+opp.headToHead.text+' ('+opp.headToHead.source+').');
    if(!historyLines.length)historyLines.push('Opponent and head-to-head history not yet verified.');
    var research=(opp&&Array.isArray(opp.playerResearch)?opp.playerResearch:[]).filter(function(item){return item&&item.name&&item.text&&item.source;}).slice(0,5);
    var researchMarkup=research.length?research.map(function(item){return '<p><b>'+v(item.name)+':</b> '+v(item.text)+' <span>('+v(item.source)+')</span></p>';}).join(''):'<p>Player background research is not yet available.</p>';
    document.getElementById('printSheet').innerHTML=
      '<article class="basketball-print-sheet"><div class="bb-lincoln-page"><header><div><p class="print-kicker">LINCOLN CHRISTIAN BASKETBALL</p><h1>Lincoln Christian vs '+html(game.opponent)+'</h1><p>'+html(formatFullDate(game.date))+' · '+html(timeText)+(game.deskNote?' · '+html(game.deskNote):'')+' · '+html(game.venue || game.site || 'Site TBD')+'</p></div><strong>'+html(sportLabels[sport].toUpperCase())+' GAME SHEET</strong></header>'+
      '<section class="bb-print-team"><h2>Lincoln season · '+(opp&&opp.pollLabel?v(opp.pollLabel)+' · ':'')+v(feed.games)+' Hudl games</h2><p><b>PTS</b> '+v(t.pf)+' · '+v(a.ppg)+' PPG &nbsp; <b>OPP PTS</b> '+v(t.pa)+' · '+v(a.papg)+' PAPG &nbsp; <b>FG</b> '+v(t.fgm)+'/'+v(t.fga)+' ('+v(a.fgPct)+') &nbsp; <b>3PT</b> '+v(t.threeM)+'/'+v(t.threeA)+' ('+v(a.threePct)+') &nbsp; <b>FT</b> '+v(t.ftm)+'/'+v(t.fta)+' ('+v(a.ftPct)+')<br><b>REB</b> '+v(t.reb)+' · '+v(a.reb)+'/G &nbsp; <b>AST</b> '+v(t.ast)+' · '+v(a.ast)+'/G &nbsp; <b>TO</b> '+v(t.turnovers)+' · '+v(a.turnovers)+'/G &nbsp; <b>STL</b> '+v(t.steals)+' · <b>BLK</b> '+v(t.blocks)+' · <b>CHG</b> '+v(t.charges)+'</p></section>'+

      '<section class="bb-full-roster"><h2>Lincoln Christian · player season stats</h2><p class="bb-roster-note">Hudl · through Dec. 18'+html(checkLabel)+' · — unavailable · '+v(feed.games)+' selected Hudl games'+(sport==='girls-basketball'?' · includes Dec. 10 vs Dale JV · some events unassigned':' · Hudl and OSSAA differ for Sequoyah, Duncan and Capitol Hill')+'.</p>'+table(roster,true)+'</section>'+
      '<section class="bb-running-score"><h2>Running score by quarter</h2><p>Lincoln Christian vs '+html(game.opponent)+'</p><table><thead><tr><th>1ST</th><th>2ND</th><th>3RD</th><th>4TH</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table></section>'+
      '</div><section class="bb-opponent-page"><h2>'+html(game.opponent)+' · team season summary</h2><div class="bb-print-opponent">'+oppSummary+'</div>'+(opp?'<h2>Opponent player stats</h2><p class="bb-roster-note">'+html(opp.sourceName)+'. '+html(opp.note)+'</p>'+(opp.players.length?table(opp.players,false):''):'<p>No verified opponent player stats are available.</p>')+'<div class="bb-player-research"><h2>Opponent player research</h2>'+researchMarkup+'</div><div class="bb-print-history"><h2>Opponent &amp; matchup history</h2>'+historyLines.map(function(line){return '<p>'+v(line)+'</p>';}).join('')+'</div></section>'+
      '</article>';
    return true;
  }

function renderOpponent(game,sport,html){
  var opp=game && /collinsville/i.test(game.opponent || '') && window.LincolnCollinsville && window.LincolnCollinsville[sport];
    if(!opp && window.basketballScout)opp=window.basketballScout(sport,game);
  function mark(v){return v===undefined||v===null||v===''?'—':html(v);}
  if(!opp)return '<section class="stat-team"><h2>'+html(game?game.opponent:'Opponent')+' basketball stats</h2><p class="source-note">No opponent stats are available for this game.</p></section>';
  var rows=opp.players.map(function(p){return '<tr><td>'+mark(p.number)+'</td><td><strong>'+html(p.name)+'</strong></td><td>'+mark(p.gp)+'</td><td>'+mark(p.pts)+'</td><td>'+mark(p.ppg)+'</td><td>'+mark(p.fgPct)+'</td><td>'+mark(p.threePct)+'</td><td>'+mark(p.ftPct)+'</td><td>'+mark(p.reb)+'</td><td>'+mark(p.ast)+'</td><td>'+mark(p.turnovers)+'</td><td>'+mark(p.steals)+'</td><td>'+mark(p.blocks)+'</td></tr>';}).join('');
  var sample=opp.team?'<p><strong>Scouting film totals (not season):</strong> '+mark(opp.team.pf)+'–'+mark(opp.team.pa)+' points · FG '+html(opp.team.fg)+' · 3PT '+html(opp.team.three)+' · FT '+html(opp.team.ft)+' · REB '+mark(opp.team.reb)+' · AST '+mark(opp.team.ast)+' · TO '+mark(opp.team.to)+'</p>':(opp.summaryText?'<p>'+html(opp.summaryText)+' <a href="'+html(opp.summarySource)+'" target="_blank" rel="noreferrer">OSSAA results ↗</a></p>':'<p>Full team totals are not available for this reported sample.</p>');
  if(opp.team&&opp.summaryText)sample='<p>'+html(opp.summaryText)+' <a href="'+html(opp.summarySource)+'" target="_blank" rel="noreferrer">OSSAA results ↗</a></p>'+sample;
  return '<section class="stat-team"><div class="stat-source"><strong>'+html(game.opponent)+' · '+html(opp.sourceName)+'</strong><p>'+html(opp.note)+html(opp.caveat?" "+opp.caveat:"")+'</p><a href="'+html(opp.source)+'" target="_blank" rel="noreferrer">Open source ↗</a></div>'+sample+'<div class="table-scroll"><table class="basketball-player-table"><thead><tr><th>#</th><th>Player</th><th>GP</th><th>PTS</th><th>PTS/GP</th><th>FG%</th><th>3PT%</th><th>FT%</th><th>REB</th><th>AST</th><th>TO</th><th>STL</th><th>BLK</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="source-note">— means not available; recorded totals are not assumed to include every game.</p></section>';
}
window.LincolnBasketballSheet={renderPrint:renderPrint,renderOpponent:renderOpponent};
}());