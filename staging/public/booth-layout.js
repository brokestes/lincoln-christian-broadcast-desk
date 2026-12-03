/* Private staging presentation only. Existing data and note fields are retained. */
(function () {
  if (!document.getElementById('deskView')) return;
  var nav=document.querySelector('.desk-subnav');
  var more=document.createElement('details'); more.className='booth-more';
  var summary=document.createElement('summary'); summary.textContent='More'; more.appendChild(summary);
  ['opponent-schedule','standings','history','sources','print'].forEach(function(name){var tab=nav.querySelector('[data-desk-tab="'+name+'"]'); if(tab)more.appendChild(tab);});
  ['color','live','rosters','prep','stats'].forEach(function(name){var tab=nav.querySelector('[data-desk-tab="'+name+'"]');if(tab)nav.insertBefore(tab,nav.firstChild);});
  nav.appendChild(more);
  var prepTab=nav.querySelector('[data-desk-tab="prep"]'); if(prepTab)prepTab.textContent='Game notes';
  var prepTitle=document.querySelector('#desk-panel-prep .panel-heading h2');if(prepTitle)prepTitle.textContent='Game notes';
  document.addEventListener('keydown',function(e){
    if(!e.target.matches('[data-desk-tab]') || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    var tabs=Array.from(nav.querySelectorAll('[data-desk-tab]')), current=tabs.indexOf(e.target);
    var next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    e.preventDefault();e.stopImmediatePropagation();more.open=more.contains(tabs[next]);tabs[next].click();tabs[next].focus();
  },true);

  var home=document.getElementById('homeView'), homeGrid=home.querySelector('.home-grid');
  var status=document.getElementById('homePrepStatus'); if(status && homeGrid)home.insertBefore(status,homeGrid);
  function collapse(node,label){if(!node)return;var d=document.createElement('details');d.className='booth-collapsible';var s=document.createElement('summary');s.textContent=label;node.parentNode.insertBefore(d,node);d.appendChild(s);d.appendChild(node);}
  collapse(home.querySelector('.home-legacy'),'Program history');
  collapse(home.querySelector('.home-pulse'),'Season records');
  collapse(home.querySelector('.home-upcoming'),'Upcoming events');

  var prep=document.getElementById('desk-panel-prep'), fieldGrid=prep.querySelector('.field-grid');
  var essentials=document.createElement('section'); essentials.className='booth-essentials field-wide';
  var heading=document.createElement('h3');heading.textContent='On-air essentials';essentials.appendChild(heading);
  var content=document.createElement('div');content.className='booth-essentials-content';essentials.appendChild(content);
  fieldGrid.insertBefore(essentials,fieldGrid.firstChild);
  var sources=['lincolnStoryHighlights','opponentStoryHighlights','keysHighlights'];
  function refreshEssentials(){
    content.replaceChildren();
    sources.forEach(function(id){var root=document.getElementById(id);if(!root)return;var first=root.querySelector('li');if(!first)return;var group=document.createElement('div');var title=document.createElement('strong');title.textContent=id==='lincolnStoryHighlights'?'Lincoln':id==='opponentStoryHighlights'?'Opponent':'Matchup';group.appendChild(title);group.appendChild(first.cloneNode(true));content.appendChild(group);});
    if(!content.children.length)content.textContent='No sourced game highlights are available yet.';
  }
  sources.forEach(function(id){var root=document.getElementById(id);if(!root)return;var input=root.parentNode.querySelector('textarea');if(input)root.parentNode.insertBefore(input,root);var d=document.createElement('details');d.className='booth-research';var s=document.createElement('summary');s.textContent='Show full research and sources';root.parentNode.insertBefore(d,root);d.appendChild(s);d.appendChild(root);new MutationObserver(refreshEssentials).observe(root,{childList:true,subtree:true});});
  refreshEssentials();
  // Keep every original note field and its existing storage key, but group the
  // less-used fields into one expandable section instead of deleting content.
  var additional=document.createElement('details');additional.className='booth-collapsible field-wide';
  var additionalLabel=document.createElement('summary');additionalLabel.textContent='More notes and full research';additional.appendChild(additionalLabel);
  var notesGrid=document.createElement('div');notesGrid.className='field-grid booth-extra-notes';additional.appendChild(notesGrid);
  Array.from(fieldGrid.children).filter(function(n){return n!==essentials && !n.querySelector('[data-note="opening"]');}).forEach(function(n){notesGrid.appendChild(n);});
  fieldGrid.appendChild(additional);

  // Show team-matched published football player stats beside roster entries.
  // Require an exact number and normalized name, and avoid future-season data.
  function addRosterStats() {
    var root=document.getElementById('deskRoster'), context=window.LincolnAssistantContext && window.LincolnAssistantContext();
    if(!root||!context||context.sport!=='football'||!window.LincolnWeekly)return;
    var selected=document.querySelector('#deskTeamSwitch [data-roster-team].selected');
    var team=selected && selected.dataset.rosterTeam==='opponent'?context.opponent:'Lincoln Christian';
    var stats=window.LincolnWeekly.teamStatData(team,{date:context.date,opponent:context.opponent});
    if(!stats||!stats.updatedAt||stats.updatedAt.slice(0,4)!==context.date.slice(0,4)||stats.updatedAt.slice(0,10)>context.date)return;
    var normalize=function(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,' ');};
    root.querySelectorAll('.person-row').forEach(function(row){
      var name=row.querySelector('strong'),number=row.querySelector('.num');if(!name||!number)return;
      var info=[];
      [['Passing',['Yds','TD','Int']],['Rushing',['Yds','TD']],['Receiving',['Rec','Yds','TD']],['Tackles',['Tot Tckls','TFL']]].forEach(function(spec){
        var table=(stats.tables||[]).find(function(t){return t.title===spec[0];});if(!table)return;
        var ni=table.headers.indexOf('Athlete Name'),ji=table.headers.indexOf('#');if(ni<0||ji<0)return;
        var matches=table.rows.filter(function(r){return normalize(r[ni])===normalize(name.textContent)&&String(r[ji]).trim()===number.textContent.trim().replace(/^#/,'');});
        if(matches.length!==1)return;var values=spec[1].map(function(k){var i=table.headers.indexOf(k),v=matches[0][i];return i>=0&&v!==''&&v!=null?v+' '+k:'';}).filter(Boolean);
        if(values.length)info.push(spec[0]+': '+values.join(' · '));
      });
      if(!info.length)return;var old=row.querySelector('.booth-player-stats');if(old)old.remove();
      var node=document.createElement('div');node.className='booth-player-stats';node.textContent=info.join(' | ')+' · Published season snapshot, updated '+stats.updatedAt.slice(0,10)+'. ';
      if(/^https:\/\//.test(stats.source||'')){var link=document.createElement('a');link.href=stats.source;link.target='_blank';link.rel='noreferrer';link.textContent='Stats source ↗';node.appendChild(link);}
      name.parentNode.appendChild(node);
    });
  }
  var rosterRoot=document.getElementById('deskRoster');if(rosterRoot){new MutationObserver(addRosterStats).observe(rosterRoot,{childList:true});addRosterStats();}

  function simplifyStats(root) {
    var groupNav=root.querySelector('.stat-group-nav');
    if (!groupNav) return; // Basketball and unavailable-data messages stay intact.
    var previous=root.querySelector('.booth-leaders-block'); if(previous)previous.remove();
    var leaders=document.createElement('section'); leaders.className='booth-leaders-block';
    var h=document.createElement('h3'); h.textContent='Leaders from published player rows'; leaders.appendChild(h);
    var note=document.createElement('p');note.className='source-note';note.textContent='Player games are shown for coverage. Team totals may cover a different number of games; use the source details above.';leaders.appendChild(note);
    var cards=document.createElement('div');cards.className='booth-leaders';leaders.appendChild(cards);
    var categories=[['Passing','YDS','pass yds'],['Rushing','YDS','rush yds'],['Receiving','YDS','rec yds'],['Tackles','TOT TCKLS','tackles']];
    categories.forEach(function(c){
      var section=Array.from(root.querySelectorAll('.stat-details')).find(function(d){return d.querySelector('summary') && d.querySelector('summary').textContent.trim().startsWith(c[0]+' ');});
      if(!section)return;
      var headers=Array.from(section.querySelectorAll('thead th')).map(function(th){return th.textContent.trim().toUpperCase();});
      var metric=headers.indexOf(c[1]), name=headers.indexOf('PLAYER'), gp=headers.indexOf('GP'); if(metric<0||name<0)return;
      var rows=Array.from(section.querySelectorAll('tbody tr')).map(function(row){var cells=row.querySelectorAll('td');var raw=cells[metric] && cells[metric].textContent.trim();return {value:raw && raw!=='—'?Number(raw.replace(/,/g,'')):NaN,name:cells[name] && cells[name].textContent.trim(),gp:gp>=0&&cells[gp]?cells[gp].textContent.trim():''};}).filter(function(r){return r.name&&Number.isFinite(r.value);});
      if(!rows.length)return;var max=Math.max.apply(null,rows.map(function(r){return r.value;}));
      rows.filter(function(r){return r.value===max;}).forEach(function(r){var card=document.createElement('div'),label=document.createElement('span'),player=document.createElement('strong'),value=document.createElement('small');label.textContent=c[0];player.textContent=r.name;value.textContent=r.value.toLocaleString()+' '+c[2]+(r.gp&&r.gp!=='—'?' · '+r.gp+' GP':'');card.append(label,player,value);cards.appendChild(card);});
    });
    if(cards.children.length)groupNav.parentNode.insertBefore(leaders,groupNav);
    root.querySelectorAll('.stat-details').forEach(function(d){d.open=false;});
  }
  // Presentation-only filters: never change the source rows or saved data.
  var statFilters={};
  function addStatFilters(root) {
    var team=root.querySelector('.stat-team');if(!team)return;
    var details=Array.from(team.querySelectorAll('.stat-details'));
    var basketball=team.querySelector('.basketball-player-table');
    if(!details.length&&!basketball)return;
    if(team.querySelector('.booth-stat-filter'))return;
    var ctx=window.LincolnAssistantContext && window.LincolnAssistantContext();
    var scope=(ctx?ctx.sport:'unknown')+'|'+root.id;
    var state=statFilters[scope]||(statFilters[scope]={search:'',category:'all'});
    var bar=document.createElement('div');bar.className='booth-stat-filter';
    var label=document.createElement('label');label.textContent='Find player or number';
    var search=document.createElement('input');search.type='search';search.placeholder='Name or jersey number';search.value=state.search;label.appendChild(search);bar.appendChild(label);
    var select;
    if(details.length){
      var categoryLabel=document.createElement('label');categoryLabel.textContent='Stat category';select=document.createElement('select');
      function addOption(value,text){var opt=document.createElement('option');opt.value=value;opt.textContent=text;select.appendChild(opt);}
      addOption('all','All categories');
      details.forEach(function(d,i){var s=d.querySelector('summary');var title=s&&s.firstChild?s.firstChild.textContent.trim():'Category '+(i+1);d.dataset.filterCategory=title;addOption(title,title);});
      if(!Array.from(select.options).some(function(o){return o.value===state.category;}))state.category='all';
      select.value=state.category;categoryLabel.appendChild(select);bar.appendChild(categoryLabel);
    }
    var reset=document.createElement('button');reset.type='button';reset.textContent='Clear filters';bar.appendChild(reset);
    var status=document.createElement('p');status.className='booth-filter-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');bar.appendChild(status);
    var after=team.querySelector('.stat-source');if(after)after.insertAdjacentElement('afterend',bar);else team.insertBefore(bar,team.firstChild);
    function match(row,query){var cells=row.querySelectorAll('td');if(cells.length<2)return false;return (cells[0].textContent+' '+cells[1].textContent).toLowerCase().replace(/#/g,'').includes(query);}
    function apply(){
      var query=state.search.trim().toLowerCase().replace(/#/g,''),category=select?state.category:'all', active=!!query||category!=='all',count=0;
      if(details.length){
        details.forEach(function(d){
          if(active&&d.dataset.filterWasOpen===undefined)d.dataset.filterWasOpen=d.open?'1':'0';
          var categoryOK=category==='all'||d.dataset.filterCategory===category,rows=Array.from(d.querySelectorAll('tbody tr')), matches=0;
          rows.forEach(function(row){var show=!query||match(row,query);row.hidden=!show;if(show)matches++;});
          var foot=d.querySelector('tfoot');if(foot)foot.hidden=!!query;
          d.hidden=!categoryOK||(!!query&&!matches);
          if(!d.hidden){count+=matches;if(active)d.open=true;}
          if(!active&&d.dataset.filterWasOpen!==undefined){d.open=d.dataset.filterWasOpen==='1';delete d.dataset.filterWasOpen;}
        });
        team.querySelectorAll('section[id$="Stats"]').forEach(function(section){section.hidden=!Array.from(section.querySelectorAll('.stat-details')).some(function(d){return !d.hidden;});});
        var leaders=team.querySelector('.booth-leaders-block');if(leaders)leaders.hidden=active;
        status.textContent=active?(count?count+' matching player rows. The same player may appear in more than one category.':'No matching player rows in the published tables.'):'Choose a category or search across all tables.';
      } else {
        var countRows=0;Array.from(basketball.querySelectorAll('tbody tr')).forEach(function(row){var show=!query||match(row,query);row.hidden=!show;if(show)countRows++;});
        status.textContent=query?(countRows?countRows+' matching players.':'No matching players in the published table.'):'Search the player table by name or number.';
      }
    }
    search.addEventListener('input',function(){state.search=search.value;apply();});
    if(select)select.addEventListener('change',function(){state.category=select.value;apply();});
    reset.addEventListener('click',function(){state.search='';state.category='all';search.value='';if(select)select.value='all';apply();});
    apply();
  }
  ['seasonStats','opponentStats'].forEach(function(id){var root=document.getElementById(id);if(!root)return;function update(){simplifyStats(root);addStatFilters(root);}new MutationObserver(update).observe(root,{childList:true});update();});
})();
