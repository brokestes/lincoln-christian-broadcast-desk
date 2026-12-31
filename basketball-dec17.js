(function(){
  'use strict';
  // Results from the opponent's perspective. Archived games checked Dec. 17. Keep OSSAA checks separate from Hudl samples.
  var seq='Sequoyah Tahlequah', dale='Dale', lcB='https://ossaarankings.com/PrintSchedule.aspx?sel=ts&t=181238';
  var items={
    'girls-basketball':{
      '2027-01-05':{name:'Holland Hall',match:/holland hall/i,coach:'Crystal Lawson',rank:14,
        url:'https://ossaarankings.com/Default.aspx?op=t&p=1&sel=teamschedule&t=186959',
        checked:'Dec. 31, 2026',resultsChecked:'Dec. 31, 2026',through:'Dec. 18',
        pollLabel:'3A #3 (Dec 21)',pollNote:'Dec. 21 OSSAA Class 3A poll · Lincoln No. 3, Holland Hall No. 14.',
        games:[['12/01','Fairland',70,9],['12/05','Regent Prep',44,33],['12/07','Collinsville',46,52],['12/11','Inola',59,23],['12/12','Siloam Springs',69,56],['12/15','Metro Christian',56,42],['12/18','Cascia Hall',46,53]],
        note:'Player season totals and scoring leaders unavailable. Seven team results before the Dec. 31 Casady game.',
        coachResearch:{text:'Crystal Lawson also serves as Holland Hall’s middle school athletic director. Her varsity coaching record is unverified.',source:'https://www.hollandhall.org/sport-v5/basketball/'},
        headToHead:{text:'Lincoln won both 2026 meetings, 62–19 at home Jan. 6 and 70–36 at Holland Hall Feb. 6. Selected meetings only.',source:'https://lcssports.com/sports/womens-basketball/opponent-history/holland-hall-dutch/42'},
        playerResearch:[],key:'Lincoln beat Collinsville 51–37 and Metro 70–27. Holland Hall lost 52–46 to Collinsville and beat Metro 56–42. Can Lincoln keep Holland Hall below 40 as it did in both meetings last season?',
        schedule:'Jan. 5 at Holland Hall · Lincoln lists 6 PM CT, OSSAA lists 6:15 PM. Confirm varsity tip.',scheduleURL:'https://lcssports.com/sports/womens-basketball/schedule'},
      '2026-12-30':{name:'Carl Albert',match:/carl albert/i,coach:'Kyle Richey',coachRecord:'Not verified',
        classification:'5A',url:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=177433',
        games:[['12/28','Broken Bow',41,48]],checked:'Dec. 30, 2026',through:'Dec. 28',
        summaryOverride:'Class 5A · coach Kyle Richey · defending 5A champion · lost 48–41 to Broken Bow Dec. 28. Full current record and Dec. 29 score not verified.',
        note:'Player season totals and current roster not verified. Returning starters Hadyn Harrell and Zoie Johnson were reported by Carl Albert athletics. Confirm current availability before air.',
        caveat:'Pawhuska beat Lincoln 65–59 on Dec. 29. Carl Albert won 54–52 for seventh place Dec. 30.',
        headToHead:{text:'Carl Albert beat Lincoln 54–52 in the Dec. 30, 2026 seventh-place game. Earlier meetings unverified.',source:'https://ossaarankings.com/PrintSchedule.aspx?sel=teamschedule&t=181239'},
        playerResearch:[],
        resultsChecked:'Dec. 31, 2026',schedule:'Dec. 30 · 9 AM CT · Carl Albert 54, Lincoln 52 at BOK Center.',scheduleURL:'https://ossaarankings.com/PrintSchedule.aspx?sel=ts&t=177433'},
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
        note:'Dale varsity · Dec. 11 only. Smith and Hill scored 32 of 43 against Lincoln.',
        key:'Lincoln scored 50 points in the paint in the 75–43 win. Watch whether Dale can force more jump shots in the rematch.',
        schedule:'VERIFY BEFORE AIR · Lincoln and Dale OSSAA list Dec. 18 at 7 PM.',scheduleURL:'https://ossaarankings.com/Default.aspx?op=t&p=1&sel=teamschedule&t=181239'},
      '2026-12-29':{name:'Pawhuska',match:/pawhuska/i,coach:'David Lampton',classification:'2A',rank:2,
        coachRecord:'Not verified',
        url:'https://ossaarankings.com/PrintSchedule.aspx?sel=ts&t=183087',
        games:[['11/30','Dewey',77,16],['12/07','Oklahoma Union',102,9],['12/10','Gravette (AR)',71,35],['12/12','Mannford',71,35],['12/15','Nowata',77,22],['12/18','Ripley',61,20],['12/19','Hominy',72,24],['12/28','Union',52,68]],
        checked:'Dec. 29, 2026',resultsChecked:'Dec. 31, 2026',through:'Dec. 28',
        statURL:'https://www.maxpreps.com/ok/basketball/girls/26-27/district/89er--east/stat-leaders/scoring/ppg/?leagueid=179c9458-e237-41fe-bbf4-21628aa4d174',
        statSourceName:'MaxPreps · seven reported games through Dec. 19',
        seasonPlayers:[
          {number:'5',name:'Brooklyn Miles',gp:7,pts:182,ppg:26.0,fgPct:'63%',threePct:'39%',ftPct:'80%',reb:76,ast:59,turnovers:15,steals:58},
          {number:'23',name:'Laine Dooley',gp:7,pts:119,ppg:17.0,fgPct:'51%',threePct:'20%',ftPct:'67%',reb:15,ast:22,turnovers:14,steals:38},
          {number:'',name:'Mylee Jensen',gp:7,pts:45,ppg:6.4,fgPct:'36%',threePct:'19%',ftPct:'50%',reb:13,ast:6,turnovers:3,steals:7},
          {number:'3',name:'Joely Bell',gp:7,pts:41,ppg:5.9,fgPct:'50%',threePct:'100%',ftPct:'45%',reb:36,ast:8,turnovers:8,steals:23},
          {number:'',name:'Emillie Curry',gp:7,pts:34,ppg:4.9,fgPct:'48%',threePct:'0%',ftPct:'33%',reb:32,ast:16,turnovers:9,steals:20},
          {number:'0',name:'Preslee Long',gp:7,pts:31,ppg:4.4,fgPct:'42%',threePct:'67%',ftPct:'21%',reb:18,ast:7,turnovers:8,steals:9},
          {number:'24',name:'Audrianna Miles',gp:7,pts:19,ppg:2.7,fgPct:'24%',threePct:'31%',ftPct:'50%',reb:22,ast:3,turnovers:10,steals:8},
          {number:'15',name:'Katie Drummond',gp:7,pts:17,ppg:2.4,fgPct:'37%',threePct:'0%',ftPct:'75%',reb:21,ast:2,turnovers:4,steals:3},
          {number:'',name:'Allie Henley',gp:3,pts:7,ppg:2.3,fgPct:'18%',threePct:'0%',ftPct:'50%',reb:10,ast:1,turnovers:0,steals:3},
          {number:'4',name:'Ally Wilson',gp:7,pts:15,ppg:2.1,fgPct:'25%',threePct:'28%',ftPct:'0%',reb:3,turnovers:1,steals:3},
          {number:'34',name:'Sidney Big Eagle',gp:7,pts:15,ppg:2.1,fgPct:'25%',threePct:'0%',ftPct:'70%',reb:11,ast:3,turnovers:5,steals:6},
          {number:'',name:'Avah Henley',gp:3,pts:6,ppg:2.0,fgPct:'22%',threePct:'0%',ftPct:'29%',reb:6,ast:2,turnovers:4,steals:2}
        ],
        headToHead:{text:'Lincoln Christian beat Pawhuska 34–32 on Dec. 12, 2015 at the Nowata Tournament. Complete series not verified.',source:'https://www.maxpreps.com/ok/tulsa/lincoln-christian-bulldogs/athletes/reagan-case/?careerid=np37nfmvqv7m6'},
        playerResearch:[
          {name:'Brooklyn Miles',text:'Junior guard. Seven coach-entered games through Dec. 19: 26.0 PPG, 10.9 RPG, 8.4 APG and 8.3 SPG.',source:'https://www.maxpreps.com/ok/pawhuska/pawhuska-huskies/athletes/brooklyn-miles/basketball/girls/stats/?careerid=s69l3glp637sc'},
          {name:'Laine Dooley',text:'Seven reported games through Dec. 19: 119 points, 17.0 PPG.',source:'https://www.maxpreps.com/ok/basketball/girls/26-27/district/89er--east/stat-leaders/scoring/ppg/?leagueid=179c9458-e237-41fe-bbf4-21628aa4d174'},
          {name:'Mylee Jensen',text:'Seven reported games through Dec. 19: 45 points, 6.4 PPG. Jersey number conflicts across public rosters; confirm before air.',source:'https://www.maxpreps.com/ok/basketball/girls/26-27/district/89er--east/stat-leaders/scoring/ppg/?leagueid=179c9458-e237-41fe-bbf4-21628aa4d174'},
          {name:'Joely Bell',text:'Seven reported games through Dec. 19: 41 points and 36 rebounds.',source:'https://www.maxpreps.com/ok/basketball/girls/26-27/district/89er--east/stat-leaders/rebounds/rpg/?leagueid=179c9458-e237-41fe-bbf4-21628aa4d174'}
        ],
        note:'Partial sample: seven games through Dec. 19, before the Dec. 28 Union game. Some public roster numbers conflict and are left blank; confirm before air. Direct X profiles unavailable.',
        caveat:'Union beat Pawhuska 68–52 Dec. 28 according to OSSAA. Bixby beat Lincoln 58–50. Pawhuska beat Lincoln 65–59 on Dec. 29 (OSSAA and TPS).',
        key:'Miles averaged 26.0 points and 8.4 assists over seven reported games; track both her scoring and creation.',keySource:'https://www.maxpreps.com/ok/pawhuska/pawhuska-huskies/athletes/brooklyn-miles/basketball/girls/stats/?careerid=s69l3glp637sc',
        pollLabel:'3A #3 (Dec 21)',pollNote:'Week 2 · Lincoln is No. 3 in Class 3A.',
        schedule:'Dec. 29, noon Central vs Pawhuska at BOK Center; MaxPreps and the bracket agree.',scheduleURL:'https://www.maxpreps.com/ok/basketball/girls/game/lincoln-christian-tulsa-vs-pawhuska/12-29-2026/?c=e84fb139-ce40-4928-a57e-42ceecf2e933'},
      '2026-12-28':{name:'Bixby',match:/bixby/i,coach:'Rylie Littlejohn',coachRecord:'31–7 reported in second-year notes; current tenure record not verified',
        url:'https://ossaarankings.com/Default.aspx?sel=teamschedule&t=176663',
        games:[['12/01','Bartlesville',63,17],['12/05','Union',40,45],['12/08','Sand Springs',62,24],['12/10','Greenland (AR)',49,47],['12/11','Northside (AR)',36,35],['12/12','North Little Rock (AR)',55,58],['12/15','Putnam City West',60,10],['12/18','Midwest City',60,45],['12/19','Greenwood (AR)',54,43]],
        checked:'Dec. 25, 2026',resultsChecked:'Dec. 25, 2026',through:'Dec. 19',
        statURL:'https://www.maxpreps.com/ok/basketball/girls/26-27/district/6a-district-4/stat-leaders/scoring/gp/?leagueid=cdd3b8b6-913c-413f-bce5-54767e457287',
        statSourceName:'MaxPreps district leaderboards · season data through nine team games',
        seasonPlayers:[
          {number:'1',name:'Kourtney Wright',gp:9,pts:191,ppg:21.2,fgPct:'48%',threePct:'38%',ftPct:'89%',reb:30,ast:22,turnovers:21,steals:14},
          {number:'22',name:'Kerrington Campbell',gp:9,pts:112,ppg:12.4,fgPct:'41%',threePct:'41%',ftPct:'71%',reb:51,ast:27,turnovers:31,steals:29,blocks:1},
          {number:'5',name:'Avery Iliff',gp:9,pts:46,ppg:5.1,fgPct:'33%',threePct:'31%',ftPct:'100%',reb:17,ast:20,turnovers:8,blocks:2},
          {number:'2',name:'Hallie Jewell',gp:9,pts:40,ppg:4.4,fgPct:'36%',threePct:'33%',ftPct:'33%',reb:25,ast:13,turnovers:7},
          {number:'4',name:'Payton Neffendorf',gp:9,pts:32,ppg:3.6,fgPct:'41%',threePct:'25%',ftPct:'50%',ast:11,turnovers:13,steals:13,blocks:5},
          {number:'3',name:'Cheyenne Hooks',gp:3,pts:8,ppg:2.7,fgPct:'43%',threePct:'25%',ftPct:'50%',turnovers:2,steals:5},
          {number:'23',name:'Jessa Arant',gp:4,pts:10,ppg:2.5,fgPct:'71%',reb:9,turnovers:6,steals:8,blocks:1},
          {number:'20',name:'Heidi Gruenwald',gp:8,reb:19},
          {number:'44',name:'Reese Painter',gp:4,reb:6},
          {number:'13',name:'Sadie Texter'},
          {number:'21',name:'Keeli Zumwalt'},
          {number:'33',name:'Ella Agudile'},
          {number:'35',name:'Laurel Broussard'}
        ],
        opponentHistory:{text:'Bixby athletics reported its girls basketball state title in 1957 (as of March 2023).',source:'https://bixbyathletics.org/news/bixby-girls-punch-ticket-to-state-tournament-presented-by-eds-3-day-mower/'},
        coachResearch:{text:'K2C broadcaster notes: Locust Grove graduate and member of its 2015 state championship team; played at ORU. Previously coached Preston for three years, reported 59–24 with a 2023 state tournament berth. Notes list 31–7 at Bixby in her second year and a 2025 state tournament loss to Mustang; this is a historical snapshot, not a verified current tenure record. She succeeded Tina Thomas, whose eight seasons included two runner-up finishes. Melody Stewart coached Bixby six years and reached the state final in her last season. Littlejohn also played at Northeastern State.',source:'https://music.amazon.in/podcasts/905c59ba-43c3-4cdc-92e4-3190eadcb439/episodes/3c23c421-e7f6-473c-aa90-2e2ab9328265/bixby-spartan-stadium-podcast-rylie-littlejohn-girls-basketball'},
        headToHead:{text:'Bixby won 56–31 in the 2021 Tournament of Champions final and 57–50 on Dec. 31, 2025. Broadcaster notes also list Bixby 65–25 in 2018 and Lincoln 47–44 in 2022 (older scores and 3–1 series record require confirmation).',source:'https://www.si.com/high-school/news/2021/12/30/bixby-gets-strong-defense-and-offense-as-spartans-contain-lincoln-christian-for-tournament-of-champions-girls-title'},
        playerResearch:[
          {name:'Kourtney Wright',text:'Bixby Athletics reports 11.4 PPG in 2025–26 and a Southeast Missouri State commitment; self-reported 4.3 GPA; 30 points vs Greenland in Arkansas TOC; all-tournament in broadcaster notes.',source:'https://bixbyathletics.org/news/2026-bixby-girls-basketball-presented-by-dental-care-of-bixby/; x.com/Kourt_Wright12; bixbymerch.com/blogs/bixby-news/lady-spartans-tofc-runner-up-north-little-rock-58-55-dec-13-2026'},
          {name:'Kerrington Campbell',text:'Bixby Athletics reports 7.8 PPG and 2.9 APG last season. Self-reported 4.0 GPA; MOKAN 16U EYBL. Arkansas TOC all-tournament and Heart of a Champion award; 15 points, seven assists, eight steals vs Greenwood.',source:'https://bixbyathletics.org/news/2026-bixby-girls-basketball-presented-by-dental-care-of-bixby/; https://www.maxpreps.com/news/7jIaD5hFlkqqj2oFxHhcgg/basketball-recap-greenwood-now-1-2-since-winning-5-straight.htm; xitter.gq/kerringtoncamp'},
          {name:'Avery Iliff',text:'Bixby Athletics reports 4.7 PPG last season. Committed to Henderson State; self-reported 4.3 GPA; also plays soccer and belongs to National Honor Society.',source:'https://bixbyathletics.org/news/2026-bixby-girls-basketball-presented-by-dental-care-of-bixby/; sotwe.com/avery_iliff; bixbyathletics.org/news/bixbys-avery-iliff-defines-student-athlete-presented-by-raintech-roofing-sheet-metal-gutters/'},
          {name:'Hallie Jewell',text:'Bixby Athletics reports 6.3 PPG last season. Midwest Hustle Elite; her X profile lists a 4.3 GPA while a December 2026 school article lists 4.0; verify scale/date.',source:'we.twstalker.com/hallie_jewell_; bixbyathletics.org/news/2026-bixby-girls-basketball-presented-by-dental-care-of-bixby/'},
          {name:'Payton Neffendorf',text:'MaxPreps verified profile lists a 4.0 GPA and advanced placement classes; broadcaster notes list Tulsa Elite and an honor student.',source:'maxpreps.com/ok/bixby/bixby-spartans/athletes/payton-neffendorf/bio/?careerid=7q30mhlrqg1rb'}
        ],
        filmNote:'Dec. 12 vs North Little Rock only; not season totals.',
        lastGame:'Dec. 19 · Bixby 54, Greenwood 43. Campbell: 15 points, 7 assists, 8 steals; Wright: 14 points, 6 rebounds. MaxPreps recap.',
        // Number, player, GP, points, FGM/A, 3PM/A, FTM/A, rebounds, assists
        rows:[['1','Kourtney Wright',1,18,5,20,3,10,5,5,2,3],['22','Kerrington Campbell',1,14,4,11,2,6,4,4,7,5],['2','Hallie Jewell',1,8,3,5,2,3,0,0,2,0],['5','Avery Iliff',1,8,2,7,2,5,2,2,2,2],['20','Heidi Gruenwald',1,5,1,1,0,0,3,3,3,0],['4','Payton Neffendorf',1,2,1,4,0,1,0,0,5,2],['13','Sadie Texter',1,0,0,3,0,3,0,0,0,0]],
        team:{pf:55,pa:58,fg:'16/51',three:'9/28',ft:'14/14',reb:23,ast:12,to:7},
        note:'MaxPreps leaderboards cover up to nine games; each player’s GP is shown. Dashes mean the current leaderboard did not provide a verified value. All 13 roster players are listed. Direct X profiles could not be rechecked Dec. 28; social details are earlier research.',
        caveat:'Three straight wins. OSSAA now lists Putnam City West as 60–10, previously 59–10.',
        key:'Finish the stop. Bixby had 15 offensive rebounds and 18 second-chance points against North Little Rock. Track how often Lincoln gets the first rebound after a perimeter miss.',
        pollLabel:'3A #3 (Dec 21)',pollNote:'Week 2 · Lincoln is No. 3 in Class 3A with 800 points.',
        bracket:'Bixby 58–50, Pawhuska 65–59, Carl Albert 54–52. Lincoln finished eighth.',
        bracketURL:'https://resources.finalsite.net/images/v1796247825/tulsaschoolsorg/mpneldy6yxazb84xogql/2026GirlsBracket.pdf',
        schedule:'Tournament of Champions · Dec. 28 at 7 PM CT, BOK Center.',scheduleURL:'https://www.bokcenter.com/events/detail/tournament-of-champions-61'}
    },
    'boys-basketball':{
      '2027-01-05':{name:'Holland Hall',match:/holland hall/i,coach:'Teddy Owens',rank:14,
        coachResearch:{text:'Teddy Owens previously coached Lincoln Christian and worked on college staffs at OU, Oklahoma State and Nebraska.',source:'https://www.hollandhall.org/sport-v5/basketball/'},
        headToHead:{text:'Lincoln won 52–50 at home Jan. 6, 2026. Holland Hall won the Feb. 6 rematch 43–40. Selected meetings only.',source:'https://lcssports.com/sports/boys-basketball/opponent-history/holland-hall-dutch/42'},
        playerResearch:[],
        pollLabel:'3A outside top 20 (Dec 21)',pollNote:'Week 2 · Lincoln is outside the Class 3A top 20. Holland Hall is No. 14 with 265 points.',
        url:'https://www.ossaarankings.com/PrintSchedule.aspx?sel=ts&t=186958',
        checked:'Dec. 25, 2026',resultsChecked:'Dec. 31, 2026',through:'Dec. 19',
        games:[['12/01','Fairland',50,35],['12/05','Regent Prep',75,50],['12/08','Inola',58,52],['12/10','Collinsville',63,62],['12/12','Fort Gibson (OT)',62,64],['12/15','Metro Christian',46,53],['12/18','Cascia Hall',37,87],['12/19','Sand Springs',42,64]],
        rows:[['24','Layton Owens',2,45,15,29,6,13,9,12,11,9],['1','Mekko Coon',2,16,7,12,2,4,0,0,3,4],['2','Kobe Colbert',2,13,5,10,3,7,0,0,2,4],['11','Slone Synar',2,11,5,16,0,0,1,1,20,3],['12','Jarrett Johnson',2,8,3,7,2,5,0,0,2,0],['23','Trevor Toole',2,8,4,11,0,3,0,0,6,1],['21','Carson Hackett',2,3,1,2,0,1,1,3,1,0],['42','Camdon Cool',2,3,1,3,1,3,0,0,1,0]],
        team:{pf:109,pa:115,fg:'42/91',three:'14/36',ft:'11/16',reb:50,ast:21,to:25},
        note:'Two games only · Owens scored 20 vs Collinsville (Dec. 10) and 25 vs Metro (Dec. 15), with 9 assists overall. Synar grabbed 8 and 12 rebounds, 40% of Holland Hall’s total. Named players account for 107 of 109 points and 46 of 50 rebounds. Unidentified #31 had 2 points and 2 rebounds vs Metro. One rebound vs Collinsville has no name or number. The team total exceeds all player rows by one rebound.',
        caveat:'Four straight losses after a 4–0 start. The Dec. 31 Casady game precedes Lincoln.',
        key:'Owens hit 6 of 13 threes in two films. Watch who takes him on switches and who boxes out Synar, who grabbed eight offensive rebounds in those games.',
        schedule:'Jan. 5 at Holland Hall · 7:30 PM CT. Both schedules agree.',scheduleURL:'https://lcssports.com/sports/boys-basketball/schedule'},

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
        schedule:'VERIFY BEFORE AIR · Dec. 18 tip disputed. Lincoln athletics and Lincoln OSSAA list 8:30 PM. Dale OSSAA lists 5:30 PM.',scheduleURL:lcB}
    }
  };
  window.basketballScout=function(sport,game){
    var d=game&&items[sport]&&items[sport][game.date];
    if(!d||!d.match.test(game.opponent)||/\bJV\b/i.test(game.opponent))return null;
    var n=d.games.length,pf=0,pa=0,w=0,last=d.games[n-1];
    d.games.forEach(function(g){pf+=g[2];pa+=g[3];if(g[2]>g[3])w++;});
    var summary=d.summaryOverride||((d.rank?(d.classification||'3A')+' No. '+d.rank:'6A')+' · '+d.coach+' · '+w+'–'+(n-w)+' vs varsity · '+(pf/n).toFixed(1)+' scored / '+(pa/n).toFixed(1)+' allowed per game · '+(d.through||'Dec. 15')+' vs '+last[1]+' '+(last[2]>last[3]?'W ':'L ')+last[2]+'–'+last[3]);
    var hudl='https://www.hudl.com/reports/teams/'+(sport==='girls-basketball'?'162299':'14289')+'/stats';
    return Object.assign({},d,{summaryText:summary,summarySource:d.url,source:d.statURL||(d.rows?hudl:d.url),
      sourceName:d.statSourceName || (d.rows?'Selected Hudl scoring · ':'OSSAA results · ')+'checked '+(d.checked||'Dec. 17, 2026'),
      players:d.seasonPlayers || (d.rows||[]).map(function(r){var p={number:r[0],name:r[1],gp:r[2],pts:r[3],ppg:(r[3]/r[2]).toFixed(1)};
        function pct(m,a){return a?(100*m/a).toFixed(1)+'%':'—';}
        if(r.length===12){p.fgPct=pct(r[4],r[5]);p.threePct=pct(r[6],r[7]);p.ftPct=pct(r[8],r[9]);p.reb=r[10];p.ast=r[11];}
        return p;})});
  };
}());
