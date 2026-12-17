(function(){
  'use strict';
  // Results from the opponent's perspective. OSSAA scores checked Dec. 17, 2026.
  var seq='Sequoyah Tahlequah', dale='Dale', lcB='https://ossaarankings.com/PrintSchedule.aspx?sel=ts&t=181238';
  var items={
    'girls-basketball':{
      '2026-12-17':{name:seq,match:/sequoyah/i,coach:'Justin Brown',rank:2,
        url:'https://ossaarankings.com/Default.aspx?op=t&p=1&sel=teamschedule&t=184209',
        games:[['12/01','North Rock Creek',76,23],['12/04','Kellyville',83,16],['12/08','Roland',52,38],['12/10','Alma (AR)',55,30],['12/11','Ada',47,38],['12/12','Sapulpa',64,44],['12/15','Keys',64,16]],
        note:'No verified individual totals. Sequoyah has held all seven opponents to 44 or fewer.',
        key:'Lincoln scored 20 points off turnovers against Collinsville. Track how often those extra possessions turn into points against No. 2 Sequoyah.',
        schedule:'Lincoln and Sequoyah list 6 PM CT on Dec. 17. Lincoln lists the NSU Event Center.',scheduleURL:'https://lcssports.com/sports/womens-basketball/schedule'},
      '2026-12-18':{name:dale,match:/dale\b/i,coach:'Eric Smith',rank:4,
        url:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=178511',
        games:[['11/17','Byng',80,45],['12/01','Latta',57,29],['12/10','Cushing',92,25],['12/11','Lincoln Christian',43,75],['12/12','Kingston',74,47],['12/15','Millwood',49,64]],
        rows:[['','Jayse Smith',1,18],['','Addison Hill',1,14]],
        note:'Dec. 11 only · Smith and Hill scored 32 of 43 against Lincoln. Dale JV excluded.',
        key:'Lincoln scored 50 points in the paint in the 75–43 win. Watch whether Dale can force more jump shots in the rematch.',
        schedule:'VERIFY BEFORE AIR · Lincoln lists Dec. 18 at 7 PM. OSSAA lists Dec. 17 at 7 PM for Dale and also lists Lincoln vs Sequoyah at 6 PM that day.',scheduleURL:'https://ossaarankings.com/Default.aspx?op=t&p=1&sel=teamschedule&t=181239'},
      '2026-12-28':{name:'Bixby',match:/bixby/i,coach:'Rylie Littlejohn',
        url:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=176663',
        games:[['12/01','Bartlesville',63,17],['12/05','Union',40,45],['12/08','Sand Springs',62,24],['12/10','Greenland (AR)',49,47],['12/11','Northside (AR)',36,35],['12/12','North Little Rock (AR)',55,58],['12/15','Putnam City West',59,10]],
        rows:[['1','Kourtney Wright',1,18],['22','Kerrington Campbell',1,14],['2','Hallie Jewell',1,8],['5','Avery Iliff',1,8],['20','Heidi Gruenwald',1,5],['4','Payton Neffendorf',1,2],['13','Sadie Texter',1,0]],
        note:'Dec. 12 only · Wright 18 and Campbell 14 in the 58–55 loss to North Little Rock.',
        schedule:'Tournament of Champions · Dec. 28 at 7 PM CT, BOK Center. Later pairings depend on results.',scheduleURL:'https://www.bokcenter.com/events/detail/tournament-of-champions-61'}
    },
    'boys-basketball':{
      '2026-12-17':{name:seq,match:/sequoyah/i,coach:'Zac Briscoe',rank:5,
        url:'https://www.ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=184208',
        games:[['12/01','North Rock Creek',98,43],['12/04','Kellyville',82,36],['12/08','Roland',70,65],['12/10','Eufaula',52,62],['12/11','Glenpool',69,46],['12/12','Kiefer',65,35],['12/15','Keys',49,38]],
        rows:[['22','Aiden Hooper',4,112],['5','Nelson Leach',4,35],['21','Azavian Duke',4,33],['2','Cam Minor',4,24]],
        note:'Four films · Dec. 8, 10, 11 and 15. Hooper scored 112 of 240 (28.0 PPG). North Rock Creek film excluded (86–35 vs 98–43).',
        key:'Watch live-ball turnovers. Sequoyah scored 26 points off turnovers against Keys. Lincoln committed 20 turnovers against Collinsville.',
        schedule:'Lincoln’s OSSAA entry lists 7:30 PM CT. School calendar lists Tahlequah Sequoyah HS with no tip time. Confirm the venue.',scheduleURL:lcB},
      '2026-12-18':{name:dale,match:/dale\b/i,coach:'Fletcher Reed',rank:4,
        url:'https://www.ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=178510',
        games:[['11/17','Byng',65,58],['12/01','Latta',48,54],['12/11','Kingston',67,59],['12/12','Oklahoma Christian School',72,67],['12/15','Millwood',63,56]],
        rows:[['1','Tryson Nash',4,79],['2','Jeremiah Skaggs',4,57],['15','Keiton Hill',4,38]],
        note:'Four films through Dec. 12 · Nash 19.8 PPG, Skaggs 14.3. Millwood film excluded (63–54 vs 63–56).',
        caveat:'OSSAA shows 6–1 including Ardmore JV and two identical Kingston entries. Counted Kingston once and excluded JV.',
        key:'Lincoln made 10 threes against Collinsville but gave up 20 turnovers. Track whether Lincoln can keep that perimeter production while cutting empty possessions.',
        schedule:'VERIFY BEFORE AIR · Dec. 18 tip disputed. Lincoln’s OSSAA entry says 8:30 PM and Dale’s says 5:30 PM. Lincoln athletics lists TBA.',scheduleURL:lcB}
    }
  };
  window.basketballScout=function(sport,game){
    var d=game&&items[sport]&&items[sport][game.date];
    if(!d||!d.match.test(game.opponent)||/\bJV\b/i.test(game.opponent))return null;
    var n=d.games.length,pf=0,pa=0,w=0,last=d.games[n-1];
    d.games.forEach(function(g){pf+=g[2];pa+=g[3];if(g[2]>g[3])w++;});
    var summary=(d.rank?'3A No. '+d.rank:'6A')+' · '+d.coach+' · '+w+'–'+(n-w)+' vs varsity · '+(pf/n).toFixed(1)+' scored / '+(pa/n).toFixed(1)+' allowed per game · Dec. 15 vs '+last[1]+' '+(last[2]>last[3]?'W ':'L ')+last[2]+'–'+last[3];
    var hudl='https://www.hudl.com/reports/teams/'+(sport==='girls-basketball'?'162299':'14289')+'/stats';
    return Object.assign({},d,{summaryText:summary,summarySource:d.url,source:d.rows?hudl:d.url,
      sourceName:(d.rows?'Selected Hudl scoring · ':'OSSAA results · ')+'checked Dec. 17, 2026',
      players:(d.rows||[]).map(function(r){return {number:r[0],name:r[1],gp:r[2],pts:r[3],ppg:(r[3]/r[2]).toFixed(1)};})});
  };
}());
