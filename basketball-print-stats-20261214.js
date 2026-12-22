(function(){"use strict";
  function renderPrint(game, data, sport, document, html, formatFullDate, sportLabels) {
    var feed=data.basketballStats || {}, team=feed.team || {}, t=team.totals || {}, a=team.averages || {};
    var checked=feed.checkedAt && new Date(feed.checkedAt);
    var checkLabel=checked && !isNaN(checked) ? ' · checked '+checked.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Chicago'}) : '';
    var names=window.LincolnHudlNames && window.LincolnHudlNames[sport];
    var roster=(data.roster || []).filter(function(p){return !names || names.indexOf(String(p.name || '').toLowerCase())>=0;}).slice();
    roster.sort(function(x,y){var xn=String(x.number || '').trim(),yn=String(y.number || '').trim();if(!xn&&yn)return 1;if(xn&&!yn)return -1;return (Number(xn)-Number(yn))||x.name.localeCompare(y.name);});
    (feed.players||[]).forEach(function(p){
      if(!roster.some(function(r){return r.name.toLowerCase()===p.name.toLowerCase();})&&(!names||names.indexOf(p.name.toLowerCase())>=0))roster.push(p);
    });
    var opp=/collinsville/i.test(game.opponent || '') && window.LincolnCollinsville && window.LincolnCollinsville[sport];
    if(!opp && window.basketballScout)opp=window.basketballScout(sport,game);
    var hint=document.getElementById('printPreviewHint');if(hint)hint.textContent='Team summaries, Lincoln player stats, running score, and opponent player stats.';
    var timeText=String(game.time || 'Time TBD');if(/^\d{1,2}:\d{2}$/.test(timeText)){var parts=timeText.split(':'),hour=Number(parts[0]);timeText=((hour%12)||12)+':'+parts[1]+(hour>=12?' PM':' AM');}
    function v(x){return x===undefined||x===null||x===''?'—':html(x);}
    function perGame(total,gp){return typeof total==='number' && gp ? (total/gp).toFixed(1) : '—';}
    function table(players,forLincoln){
      var rows=players.map(function(p){
        var stat=forLincoln?(feed.players || []).find(function(x){return x.name.toLowerCase()===p.name.toLowerCase();}):p;
        stat=stat||{};
        var rpg=stat.rpg!=null?stat.rpg:perGame(stat.reb,stat.gp),apg=stat.apg!=null?stat.apg:perGame(stat.ast,stat.gp);
        return '<tr><td>'+v(p.number)+'</td><td class="bb-player-name">'+v(p.name)+'</td><td>'+v(stat.gp)+'</td><td>'+v(stat.pts)+'</td><td>'+v(stat.ppg)+'</td><td>'+v(rpg)+'</td><td>'+v(apg)+'</td><td>'+v(stat.fgPct)+'</td><td>'+v(stat.threePct)+'</td><td>'+v(stat.ftPct)+'</td>'+(forLincoln?'<td>'+v(stat.turnovers)+'</td><td>'+v(stat.steals)+'</td><td>'+v(stat.blocks)+'</td><td>'+v(stat.charges)+'</td><td class="bb-player-tally" aria-label="Space to tally player points"></td>':'')+'</tr>';
      }).join('');
      return '<table class="bb-print-player-stats'+(forLincoln?' bb-lincoln-player-stats':'')+'"><thead><tr><th>#</th><th>Player</th><th>GP</th><th>PTS</th><th>PPG</th><th>RPG</th><th>APG</th><th>FG%</th><th>3PT%</th><th>FT%</th>'+(forLincoln?'<th>TO</th><th>STL</th><th>BLK</th><th>CHG</th><th>GAME POINTS TALLY</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table>';
    }
    var oppSummary=opp&&opp.team?'<b>FILM POINTS</b> '+v(opp.team.pf)+'–'+v(opp.team.pa)+' &nbsp; <b>FG</b> '+v(opp.team.fg)+' &nbsp; <b>3PT</b> '+v(opp.team.three)+' &nbsp; <b>FT</b> '+v(opp.team.ft)+'<br><b>REB</b> '+v(opp.team.reb)+' &nbsp; <b>AST</b> '+v(opp.team.ast)+' &nbsp; <b>TO</b> '+v(opp.team.to):(opp && opp.summaryText ? v(opp.summaryText)+ (opp.note?'<br>'+v(opp.note):'') : 'Team totals not available for the reported sample.');
    if(opp&&opp.team&&opp.summaryText)oppSummary=v(opp.summaryText)+'<br>'+oppSummary;
    if(opp&&opp.bracket)oppSummary+='<br><b>TOC</b> '+v(opp.bracket);
    document.getElementById('printSheet').innerHTML=
      '<article class="basketball-print-sheet"><header><div><p class="print-kicker">LINCOLN CHRISTIAN BASKETBALL</p><h1>Lincoln Christian vs '+html(game.opponent)+'</h1><p>'+html(formatFullDate(game.date))+' · '+html(timeText)+(game.deskNote?' · '+html(game.deskNote):'')+' · '+html(game.venue || game.site || 'Site TBD')+'</p></div><strong>'+html(sportLabels[sport].toUpperCase())+' GAME SHEET</strong></header>'+
      '<section class="bb-print-team"><h2>Lincoln season · '+(opp&&opp.pollLabel?v(opp.pollLabel)+' · ':'')+v(feed.games)+' Hudl games</h2><p><b>PTS</b> '+v(t.pf)+' · '+v(a.ppg)+' PPG &nbsp; <b>OPP PTS</b> '+v(t.pa)+' · '+v(a.papg)+' PAPG &nbsp; <b>FG</b> '+v(t.fgm)+'/'+v(t.fga)+' ('+v(a.fgPct)+') &nbsp; <b>3PT</b> '+v(t.threeM)+'/'+v(t.threeA)+' ('+v(a.threePct)+') &nbsp; <b>FT</b> '+v(t.ftm)+'/'+v(t.fta)+' ('+v(a.ftPct)+')<br><b>REB</b> '+v(t.reb)+' · '+v(a.reb)+'/G &nbsp; <b>AST</b> '+v(t.ast)+' · '+v(a.ast)+'/G &nbsp; <b>TO</b> '+v(t.turnovers)+' · '+v(a.turnovers)+'/G &nbsp; <b>STL</b> '+v(t.steals)+' · <b>BLK</b> '+v(t.blocks)+' · <b>CHG</b> '+v(t.charges)+'</p></section>'+
      '<section class="bb-print-opponent"><b>'+html(game.opponent)+(opp&&opp.team?' scouting film':opp?' · OSSAA / Hudl · Dec 17':' reported stats')+'</b><p>'+oppSummary+'</p></section>'+
      '<section class="bb-full-roster"><h2>Lincoln Christian · player season stats</h2><p class="bb-roster-note">Hudl · '+(sport==='boys-basketball'?'through Dec. 18':'through Dec. 17')+html(checkLabel)+' · — unavailable · '+v(feed.games)+' selected Hudl games'+(sport==='girls-basketball'?' · Dale JV excluded · Dec. 18 Dale stats pending · some events unassigned':' · Hudl and OSSAA differ for Sequoyah, Duncan and Capitol Hill')+'.</p>'+table(roster,true)+'</section>'+
      '<section class="bb-opponent-page"><h2>'+html(game.opponent)+' · player stats</h2>'+(opp?'<p class="bb-roster-note">'+html(opp.sourceName)+'. '+html(opp.note)+'</p>'+(opp.players.length?table(opp.players,false):''):'<p>No verified opponent player stats are available.</p>')+'</section>'+
      '<section class="bb-running-score"><h2>Running score by quarter</h2><p>Lincoln Christian vs '+html(game.opponent)+'</p><table><thead><tr><th>1ST</th><th>2ND</th><th>3RD</th><th>4TH</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table></section>'+
      '<footer>Confirm rosters, jersey numbers and game details before air.</footer></article>';
    return true;
  }

function renderOpponent(game,sport,html){
  var opp=game && /collinsville/i.test(game.opponent || '') && window.LincolnCollinsville && window.LincolnCollinsville[sport];
    if(!opp && window.basketballScout)opp=window.basketballScout(sport,game);
  function mark(v){return v===undefined||v===null||v===''?'—':html(v);}
  if(!opp)return '<section class="stat-team"><h2>'+html(game?game.opponent:'Opponent')+' basketball stats</h2><p class="source-note">No opponent stats are available for this game.</p></section>';
  var rows=opp.players.map(function(p){return '<tr><td>'+mark(p.number)+'</td><td><strong>'+html(p.name)+'</strong></td><td>'+mark(p.gp)+'</td><td>'+mark(p.pts)+'</td><td>'+mark(p.ppg)+'</td><td>'+mark(p.fgPct)+'</td><td>'+mark(p.threePct)+'</td><td>'+mark(p.ftPct)+'</td><td>'+mark(p.reb)+'</td><td>'+mark(p.ast)+'</td></tr>';}).join('');
  var sample=opp.team?'<p><strong>Film totals:</strong> '+mark(opp.team.pf)+'–'+mark(opp.team.pa)+' points · FG '+html(opp.team.fg)+' · 3PT '+html(opp.team.three)+' · FT '+html(opp.team.ft)+' · REB '+mark(opp.team.reb)+' · AST '+mark(opp.team.ast)+' · TO '+mark(opp.team.to)+'</p>':(opp.summaryText?'<p>'+html(opp.summaryText)+' <a href="'+html(opp.summarySource)+'" target="_blank" rel="noreferrer">OSSAA results ↗</a></p>':'<p>Full team totals are not available for this reported sample.</p>');
  if(opp.team&&opp.summaryText)sample='<p>'+html(opp.summaryText)+' <a href="'+html(opp.summarySource)+'" target="_blank" rel="noreferrer">OSSAA results ↗</a></p>'+sample;
  return '<section class="stat-team"><div class="stat-source"><strong>'+html(game.opponent)+' · '+html(opp.sourceName)+'</strong><p>'+html(opp.note)+html(opp.caveat?" "+opp.caveat:"")+'</p><a href="'+html(opp.source)+'" target="_blank" rel="noreferrer">Open source ↗</a></div>'+sample+'<div class="table-scroll"><table class="basketball-player-table"><thead><tr><th>#</th><th>Player</th><th>GP</th><th>PTS</th><th>PTS/GP</th><th>FG%</th><th>3PT%</th><th>FT%</th><th>REB</th><th>AST</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="source-note">— means not available; recorded totals are not assumed to include every game.</p></section>';
}
window.LincolnBasketballSheet={renderPrint:renderPrint,renderOpponent:renderOpponent};
}());