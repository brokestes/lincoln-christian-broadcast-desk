(function(){
 'use strict';
 var labels={football:'Football','boys-basketball':'Boys basketball','girls-basketball':'Girls basketball'};
 var sources={football:'https://lcssports.com/sports/football/schedule','boys-basketball':'https://lcssports.com/sports/boys-basketball/schedule','girls-basketball':'https://lcssports.com/sports/womens-basketball/schedule'};
 var api=null,feed=null,filter='all',expanded=false,busy=false,connectionWarning='',timer=null,pending=false;
 var remote='https://raw.githubusercontent.com/brokestes/lincoln-christian-broadcast-desk/main/schedule-feed.json';
 function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
 function today(now){var parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now||new Date());var values={};parts.forEach(function(p){values[p.type]=p.value;});return values.year+'-'+values.month+'-'+values.day;}
 function readableTime(time){if(!/^\d{2}:\d{2}$/.test(time||''))return 'Time TBD';var hour=+time.slice(0,2);return (hour%12||12)+time.slice(2)+' '+(hour>=12?'PM':'AM')+' CT';}
 function stamp(date){if(!date||isNaN(new Date(date)))return 'Not checked';return new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(date));}
 function validAward(a){if(a&&(a.kind!=='forfeit'||!Number.isInteger(a.score)||!Number.isInteger(a.opponentScore)||a.score<0||a.opponentScore<0||a.score===a.opponentScore||a.result!==(a.score>a.opponentScore?'W ':'L ')+a.score+'-'+a.opponentScore||!/^https:\/\/(?:www\.maxpreps\.com|lcssports\.com|www\.touchdownfridaynight\.com)\//.test(a.source)||!/^https:\/\/(?:www\.maxpreps\.com|lcssports\.com|www\.touchdownfridaynight\.com)\//.test(a.confirmationSource)||!a.checkedAt||isNaN(new Date(a.checkedAt))))throw Error('Invalid published award');}
 function verifiedBasketballFinals(value){
  var girls=value.sports['girls-basketball'];
  if(!girls||!Array.isArray(girls.events))return value;
  girls.events.forEach(function(e){
   if(e.id!=='official-girls-basketball-5613'||e.date!=='2026-12-15'||!/^Collinsville\b/i.test(e.opponent)||e.result||e.status==='cancelled')return;
   e.result='W, 51-37';e.providerStatus=e.status;e.status='completed';
   e.resultProvenance={source:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=178159',checkedAt:'2026-12-17T03:46:15.728Z',note:'OSSAA lists Collinsville losing 37–51; Hudl game report also records a 51–37 Lincoln win. School schedule was blank at check.'};
  });
  var boys=value.sports['boys-basketball'];if(boys)boys.events.forEach(function(e){if(e.id==='official-boys-basketball-5941'&&e.date==='2026-12-17'&&/sequoyah/i.test(e.opponent)&&!e.result&&e.status!=='cancelled'){e.result='L, 40-56';e.status='completed';e.resultProvenance={source:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=184208',checkedAt:'2026-12-18T14:15:00Z',note:'Sequoyah OSSAA lists 56–40. Hudl tags 55–40; confirm final.'};}});
  var corrections=[
  {sport:'girls-basketball',id:'official-girls-basketball-5615',date:'2026-12-17',opponent:/sequoyah/i,result:'L, 48-55',source:'https://sports.yahoo.com/high-school-sports/articles/lady-indians-dig-themsevles-deficit-045900807.html',note:'Tahlequah Daily Press and Hudl report a 55–48 Sequoyah win.'},
  {sport:'girls-basketball',id:'official-girls-basketball-5614',date:'2026-12-18',opponent:/dale/i,result:'W, 62-38',source:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=181239',note:'OSSAA and Hudl agree on 62–38. Dec. 18 box score available in Stats · checked Dec. 23.'},
  {sport:'boys-basketball',id:'official-boys-basketball-5942',date:'2026-12-18',opponent:/dale/i,result:'L, 29-71',source:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=181238',note:'Lincoln OSSAA and Hudl agree on 71–29.'}
  ];
  corrections.forEach(function(c){var s=value.sports[c.sport];if(!s)return;s.events.forEach(function(e){if(e.id!==c.id||e.date!==c.date||!c.opponent.test(e.opponent)||e.status==='cancelled'||e.result)return;e.result=c.result;e.status='completed';e.resultProvenance={source:c.source,checkedAt:c.date==='2026-12-18'?'2026-12-23T14:47:00Z':'2026-12-20T14:15:00Z',note:c.note};});});
  ['girls-basketball','boys-basketball'].forEach(function(sport){
    var schedule=value.sports[sport];if(!schedule)return;
    schedule.events.forEach(function(e){
      if(e.status==='cancelled')return;
      if(sport==='girls-basketball'&&e.id==='official-girls-basketball-5617'&&e.date==='2026-12-29'&&/TBA|Pawhuska/i.test(e.opponent)&&!e.result){
        e.opponent='Pawhuska';e.time='12:00';e.deskNote='TOC consolation · noon CT · MaxPreps matchup and Tulsa bracket checked Dec. 29 · Bixby final: L 50–58';
      }
      if(sport==='girls-basketball'&&e.id==='official-girls-basketball-5616'&&e.date==='2026-12-28'&&!e.result&&/TBA|Bixby/i.test(e.opponent)){e.opponent='Bixby';e.result='L, 50-58';e.status='completed';e.resultProvenance={source:'https://ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=181239',checkedAt:'2026-12-30T14:50:00Z',note:'OSSAA final, Dec. 28.'};}
      if(sport==='girls-basketball'&&e.id==='official-girls-basketball-5618'&&e.date==='2026-12-30'&&!e.result&&/TBA|Carl Albert/i.test(e.opponent)){e.opponent='Carl Albert';e.time='09:00';e.deskNote='TOC seventh place · 9 AM CT · Dec. 29 reporter and official bracket · Pawhuska final score disputed';}
      if(e.result)return;
      if(((e.id==='official-girls-basketball-5617'&&e.date==='2026-12-29')||(e.id==='official-girls-basketball-5618'&&e.date==='2026-12-30'))&&/TBA/i.test(e.opponent)&&!e.time){
        e.deskNote=(e.date==='2026-12-29'?'Win vs Bixby → 7 PM vs Union/Pawhuska winner. Loss → noon vs loser.':'7th place 9 AM · 5th noon · 3rd 4 PM · title 7 PM')+' · CT · Tulsa Public Schools bracket, Dec. 22';
      }
      if(e.id==='official-girls-basketball-5619'&&e.date==='2027-01-05'&&/holland hall/i.test(e.opponent)&&e.time==='18:00')e.deskNote='Lincoln lists 6 PM · OSSAA lists 6:15 PM · confirm tip (Dec. 22 check)';

      if(e.id==='official-boys-basketball-5941'&&e.date==='2026-12-17'&&(/^(NSU Showcase\s*-\s*(TBA)?|TBA)$/i.test(e.opponent)||/sequoyah/i.test(e.opponent))){
        if(!/sequoyah/i.test(e.opponent))e.opponent='Sequoyah Tahlequah';
        if(!e.time){e.time='19:30';e.deskNote='OSSAA · confirm venue';}
      }
      if(e.id==='official-girls-basketball-5616'&&e.date==='2026-12-28'&&(/Tournament of Champions.*TBA|^TBA$/i.test(e.opponent)||/bixby/i.test(e.opponent))){
        e.opponent='Bixby';if(!e.time)e.time='19:00';e.deskNote='Tournament of Champions · BOK Center · TPS bracket verified Dec. 22';
      }
      if(e.id==='official-boys-basketball-5942'&&e.date==='2026-12-18'&&/Dale/i.test(e.opponent))e.deskNote='OSSAA conflict · 5:30 or 8:30 PM CT';
      if(e.id==='official-girls-basketball-5614'&&e.date==='2026-12-18'&&/Dale/i.test(e.opponent))e.deskNote='Dec. 18 · 7 PM listed by Lincoln and Dale OSSAA';
    });
  });
  return value;
 }
 function validFeed(value){
  if(!value||value.version!==1||value.timeZone!=='America/Chicago'||!value.sports)throw Error('Invalid schedule feed');
Object.keys(labels).forEach(function(sport){var data=value.sports[sport];if(!data||data.source!==sources[sport]||!Array.isArray(data.events)||data.events.length>250)throw Error('Invalid sport schedule');var seen={};data.events.forEach(function(e){if(e.sport!==sport||typeof e.id!=='string'||seen[e.id]||typeof e.opponent!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(e.date)||e.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))throw Error('Invalid event');validAward(e.publishedAward);seen[e.id]=true;});});return verifiedBasketballFinals(value);
 }
 function matches(a,b){var norm=function(n){return String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');};var x=norm(a.opponent),y=norm(b.opponent);return a.sport===b.sport && (a.id===b.id || a.sourceId && a.sourceId===b.scheduleSourceId || a.date===b.date && (x===y||b.mascot&&x===norm(b.opponent+' '+b.mascot)||a.mascot&&y===norm(a.opponent+' '+a.mascot)));}
 function allEvents(state){
  var result=[];
  Object.keys(labels).forEach(function(sport){var data=feed&&feed.sports[sport];(data?data.events:[]).forEach(function(e){result.push(Object.assign({},e,{source:data.source,checkedAt:data.checkedAt}));});
   state.sports[sport].games.forEach(function(g){var local=Object.assign({},g,{sport:sport,sourceId:g.scheduleSourceId,source:sources[sport],local:true,kind:/scrimmage/i.test(g.opponent)?'Scrimmage':'Game'});if(!result.some(function(e){return matches(e,local);}))result.push(local);});
  });return result;
 }
 // OSSAA girls schedule 181239 counts Lincoln's Dec. 10 varsity win over Dale JV.
 function varsityOpponent(sport,date,opponent){
   return !/\bJV\b/i.test(opponent) ||
     (sport==='girls-basketball' && date==='2026-12-10' && /^Dale JV$/i.test(opponent.trim()));
 }
 function recordEvents(data){return (data?data.events:[]).map(function(e){return e.publishedAward?Object.assign({},e,{result:e.publishedAward.result}):e;}).filter(function(e){return (e.status!=='cancelled'||e.publishedAward)&&e.kind!=='Scrimmage'&&varsityOpponent(e.sport,e.date,e.opponent)&&/^[WLT][, ]/i.test(e.result);});}
 function upcoming(events,now){var day=today(now);return events.filter(function(e){return e.date>=day&&!e.result&&e.status!=='cancelled'&&e.status!=='completed';}).sort(function(a,b){return (a.date+(a.time||'99:99')).localeCompare(b.date+(b.time||'99:99'))||a.sport.localeCompare(b.sport);});}
 function eventButton(e,label,cls){return '<button class="'+(cls||'small-btn')+'" data-home-event="'+esc(e.id)+'" data-home-sport="'+esc(e.sport)+'">'+esc(label||'Open prep')+' <span aria-hidden="true">↗</span></button>';}
 function render(){
  if(!api)return;
  var state=api.getState(),events=allEvents(state),next=upcoming(events),day=today();
  document.getElementById('homeToday').textContent=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date())+' · Tulsa time';
  var first=next[0];
  document.getElementById('homeNext').innerHTML=first?'<div><span class="eyebrow">NEXT ON THE CALENDAR</span><strong>Lincoln vs '+esc(first.opponent)+'</strong><span>'+esc(labels[first.sport])+' · '+esc(new Date(first.date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',weekday:'short'}))+' · '+esc(readableTime(first.time))+' · '+esc(first.site)+'</span></div>'+eventButton(first,'Open game desk','home-next-button'):'<div><span class="eyebrow">NEXT ON THE CALENDAR</span><strong>No upcoming dates loaded</strong><span>Check the official schedules or add a confirmed game.</span></div>';
  var shown=next.filter(function(e){return filter==='all'||e.sport===filter;}),list=expanded?shown:shown.slice(0,8);
  document.getElementById('homeEvents').innerHTML=list.length?list.map(function(e){var date=new Date(e.date+'T12:00:00Z');return '<article class="home-event"><div class="home-event-date"><span>'+esc(date.toLocaleDateString('en-US',{timeZone:'UTC',month:'short'}))+'</span><strong>'+esc(date.getUTCDate())+'</strong><small>'+esc(date.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short'}))+'</small></div><div class="home-event-details"><span class="home-sport-tag '+esc(e.sport)+'">'+esc(labels[e.sport])+'</span>'+(e.kind==='Scrimmage'?'<span class="home-event-kind">Scrimmage</span>':'')+(e.local?'<span class="home-event-kind">Saved on this device</span>':'')+'<h3>'+esc(e.opponent)+'</h3><p>'+esc(e.date===day?'Today · ':'')+esc(readableTime(e.time))+(e.deskNote?' · '+esc(e.deskNote):'')+' · '+esc(e.site)+(e.venue?' · '+esc(e.venue):'')+'</p></div>'+eventButton(e)+'</article>';}).join(''):'<p class="source-note">No upcoming events loaded for this sport. Check its official schedule below.</p>';
  document.getElementById('homeMore').hidden=shown.length<=8;document.getElementById('homeMore').textContent=expanded?'Show fewer events':'Show all '+shown.length+' upcoming events';
  var status=feed?Object.keys(labels).map(function(s){var d=feed.sports[s],stale=!d.checkedAt||Date.now()-new Date(d.checkedAt).getTime()>24*60*60*1000;return '<a href="'+sources[s]+'" target="_blank" rel="noreferrer">'+esc(labels[s])+' ↗</a>: '+esc(stamp(d.checkedAt))+(d.status!=='ok'?' · refresh failed; retained data':stale?' · needs a fresh source check':'');}).join('<br>'):'Official feed is loading. Showing saved game dates until it arrives.';
  document.getElementById('homeFeedStatus').innerHTML=(connectionWarning?'<strong>'+esc(connectionWarning)+'</strong><br>':'')+status+'';
  document.getElementById('homeRefresh').disabled=busy;document.getElementById('homeRefresh').textContent=busy?'Checking…':'Refresh';
  var selected=state.sports[state.activeSport].games.find(function(g){return g.id===state.activeGameIds[state.activeSport];});
  document.getElementById('homeSelectedGame').textContent=selected?'Tools open your selected game: '+labels[state.activeSport]+' vs '+selected.opponent+'.':'Choose an upcoming game to start a broadcast packet.';
  var school=window.SCHOOL_HISTORY&&window.SCHOOL_HISTORY.schools['Lincoln Christian'];
  var footballTitles=school&&(school.titles||[]).find(function(t){return t[0]==='FOOTBALL';});
  var girlsTitles=school&&(school.titles||[]).find(function(t){return t[0]==='BASKETBALL (GIRLS)';});
  document.getElementById('homeLegacy').innerHTML='<div class="home-legacy-stat"><strong>'+esc(footballTitles?footballTitles[1].split(',').length:'—')+'</strong><span>Football state titles<br><small>'+esc(footballTitles?footballTitles[1]:'Not researched')+'</small></span></div><div class="home-legacy-stat"><strong>'+esc(girlsTitles?girlsTitles[1].split(',').length:'—')+'</strong><span>Girls basketball state titles<br><small>'+esc(girlsTitles?girlsTitles[1]:'Not researched')+'</small></span></div>';
document.getElementById('homeRecords').innerHTML=Object.keys(labels).map(function(sport){var data=feed&&feed.sports[sport],finals=recordEvents(data),wins=finals.filter(function(e){return /^W/i.test(e.result);}).length,losses=finals.filter(function(e){return /^L/i.test(e.result);}).length,ties=finals.length-wins-losses,last=finals[finals.length-1],award=finals.find(function(e){return e.publishedAward;});return '<article class="panel home-record-card"><span class="eyebrow">'+esc(labels[sport])+'</span><strong>'+esc(finals.length?wins+'–'+losses+(ties?'–'+ties:''):'No finals posted')+'</strong><p>'+(finals.some(function(e){return e.sport==='girls-basketball'&&e.date==='2026-12-10'&&/^Dale JV$/i.test(e.opponent);})?'Includes the Dec. 10 win over Dale JV. ':'')+esc(last?'Latest posted: '+last.result+' vs '+last.opponent+(last.publishedAward?' (forfeit; not played)':last.resultProvenance?' (verified public final; school calendar pending)':''):'Upcoming '+(data?data.season:'season')+' schedule. No record inferred from missing results.')+'</p><a href="'+sources[sport]+'" target="_blank" rel="noreferrer">Official schedule & results ↗</a><small>'+esc(stamp(data&&data.checkedAt))+(data&&data.status!=='ok'?' · retained data':'')+'</small>'+(award?'<small>Record includes a published forfeit award; not on-field production. <a href="'+esc(award.publishedAward.source)+'" target="_blank" rel="noreferrer">Award source ↗</a></small>':'')+(sport==='football'?'<small class="home-conflict">Oct. 2 score differs between sources: official 62–6, MaxPreps 61–6. Confirm with the scorekeeper.</small>':'')+'</article>';}).join('');
 }
 function applyFeed(){
  var active=document.activeElement;if(active&&active.matches&&active.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button])')){pending=true;render();return;}
  pending=false;if(api.apply&&feed)api.apply(feed);if(api.render)api.render();else render();
 }
 async function refresh(){
  if(busy)return;busy=true;render();
  try{var response=await fetch(remote+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('No feed');var value=validFeed(await response.json());if(!feed||new Date(value.generatedAt)>=new Date(feed.generatedAt))feed=value;connectionWarning='';}
  catch(e){connectionWarning='Could not retrieve the latest feed. Showing the last available schedule; check source dates below.';}
  finally{busy=false;applyFeed();}
 }
 function init(options){
  api=options;render();
  fetch('schedule-feed.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw Error('No local feed');return r.json();}).then(function(v){v=validFeed(v);if(!feed||new Date(v.generatedAt)>new Date(feed.generatedAt))feed=v;applyFeed();}).catch(function(){});
  refresh();clearInterval(timer);timer=setInterval(function(){if(!document.hidden)refresh();},300000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden){render();refresh();}});
  document.addEventListener('focusout',function(){if(pending)setTimeout(applyFeed,0);});
  document.addEventListener('click',function(event){var target=event.target.closest('[data-home-event],[data-home-section],#homeRefresh,#scheduleRefresh,#homeMore');if(!target)return;if(target.id==='homeRefresh'||target.id==='scheduleRefresh')refresh();if(target.id==='homeMore'){expanded=!expanded;render();}if(target.dataset.homeSection)api.openSection(target.dataset.homeSection);if(target.dataset.homeEvent){var entry=allEvents(api.getState()).find(function(e){return e.id===target.dataset.homeEvent&&e.sport===target.dataset.homeSport;});if(entry)api.openEvent(entry);}});
  document.getElementById('homeSportFilter').addEventListener('change',function(){filter=this.value;expanded=false;render();});
 }
 window.LincolnHome={varsityOpponent:varsityOpponent,init:init,render:render,refresh:refresh};
})();
