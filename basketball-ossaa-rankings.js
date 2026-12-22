(function () {
  "use strict";
  var polls = {
    "girls-basketball": [
      [1,"Washington (48)","8-0",880],
      [2,"Sequoyah (Tahlequah) (2)","9-0",854],
      [3,"Lincoln Christian","5-2",800],
      [4,"Millwood","5-2",714],
      [5,"Dale","6-3",678],
      [6,"Anadarko (1)","7-1",639],
      [7,"Kingston","6-3",625],
      [8,"Adair","5-1",597],
      [9,"Silo","6-1",567],
      [10,"Jones","5-1",415],
      [11,"Cascia Hall","6-2",405],
      [12,"Valliant","7-1",399],
      [13,"Kiefer","5-2",351],
      [14,"Holland Hall","5-2",324],
      [15,"Morris","7-1",268],
      [16,"Roland","6-1",263],
      [17,"Crossings Christian","5-2",215],
      [18,"Alva/Freedom","4-2",146],
      [19,"Community Christian","5-1",136],
      [20,"Blackwell","6-2",100]
    ],
    "boys-basketball": [
      [1,"Cascia Hall (39)","8-1",796],
      [2,"Crossings Christian (3)","7-0",776],
      [3,"Dale","6-2",727],
      [4,"Sequoyah (Tahlequah)","8-1",628],
      [5,"Millwood (1)","3-2",620],
      [6,"Community Christian","6-0",586],
      [7,"Roland","3-1",577],
      [8,"Chandler","7-1",508],
      [9,"Casady","6-2",489],
      [10,"Anadarko","7-1",439],
      [11,"Wyandotte (1)","7-0",424],
      [12,"Dickson","7-2",372],
      [13,"Keys (Parkhill)","7-1",318],
      [14,"Holland Hall","4-4",265],
      [15,"Chisholm","7-1",264],
      [16,"Kingston","5-3",235],
      [17,"Lindsay (1)","6-1",203],
      [18,"Jones","4-2",194],
      [19,"Eufaula","3-5",95],
      [20,"Marlow","4-1",86]
    ]
  };
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});
  }
  window.LincolnBasketballRankings = {
    render: function(panel,sport) {
      var rows = polls[sport];
      if (!rows) return false;
      var girls = sport === "girls-basketball";
      var url = "https://www.ossaarankings.com/default.aspx?sel=rankings&spGK=Basketball" + (girls ? "Girls" : "Boys") + "&sp=Basketball&g=" + (girls ? "Girls" : "Boys+") + "&y=27";
      panel.innerHTML = '<div class="section-heading"><p class="eyebrow">OSSAA RANKINGS · CLASS 3A</p><h2>' + (girls ? "GIRLS" : "BOYS") + ' BASKETBALL TOP 20</h2><p>2026–27 · Week 2 · Published December 21, 2026</p></div>' +
        '<section class="stat-team"><h3>Class 3A rankings</h3><p class="source-note">' + (girls ? 'Lincoln Christian is No. 3.' : 'Lincoln Christian is not listed in the top 20.') + ' Rank and points are from Dec. 21. W–L checked Dec. 22 as shown by OSSAA. ' + (girls ? 'Lincoln is 4–2 against varsity opponents. OSSAA includes the Dale JV win in its 5–2 record.' : 'Lincoln visits No. 14 Holland Hall on Jan. 5.') + ' Numbers in parentheses are first-place votes.</p><div class="table-wrap"><table><thead><tr><th scope="col">Rank</th><th scope="col">School</th><th scope="col">W–L</th><th scope="col">Points</th></tr></thead><tbody>' +
        rows.map(function(r){return '<tr' + (r[1].indexOf("Lincoln Christian") === 0 ? ' style="font-weight:700"' : '') + '><td>' + r[0] + '</td><td>' + escapeHtml(r[1]) + '</td><td>' + escapeHtml(r[2]) + '</td><td>' + r[3] + '</td></tr>';}).join("") +
        '</tbody></table></div><p class="source-note">Snapshot of the official poll; this table does not update automatically. <a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">View the latest OSSAA rankings ↗</a></p></section>';
      return true;
    }
  };
}());
