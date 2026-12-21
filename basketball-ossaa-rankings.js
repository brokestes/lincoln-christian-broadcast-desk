(function () {
  "use strict";
  var polls = {
    "girls-basketball": [
      [1,"Washington (49)","8-0",1032],[2,"Sequoyah (Tahlequah) (2)","9-0",949],[3,"Lincoln Christian (1)","5-2",921],[4,"Dale","5-3",843],[5,"Anadarko (1)","7-1",708],[6,"Adair","5-1",682],[7,"Kingston","6-3",667],[7,"Millwood","5-2",667],[9,"Silo","6-1",598],[10,"Holland Hall","5-2",393],[11,"Valliant","7-1",387],[12,"Kiefer","5-2",368],[13,"Jones","5-1",346],[14,"Cascia Hall","6-2",321],[15,"Crossings Christian","5-2",270],[16,"Morris","7-1",265],[17,"Blackwell","6-2",225],[18,"Roland","5-1",209],[19,"Westville","7-3",189],[20,"Alva/Freedom","4-2",188]
    ],
    "boys-basketball": [
      [1,"Cascia Hall (40)","8-1",973],[2,"Crossings Christian (5)","7-0",926],[3,"Millwood (1)","3-2",808],[4,"Dale","7-1",737],[5,"Sequoyah (Tahlequah) (1)","8-1",718],[6,"Roland (1)","2-1",671],[7,"Community Christian","6-0",623],[8,"Casady","6-2",601],[9,"Chandler (1)","7-1",598],[10,"Holland Hall","4-4",575],[11,"Wyandotte (1)","7-0",499],[12,"Anadarko","7-1",464],[13,"Dickson (1)","7-2",414],[14,"Keys (Parkhill)","7-1",396],[15,"Chisholm","7-1",371],[16,"Kingston","5-3",331],[17,"Jones","4-2",253],[18,"Eufaula","3-4",223],[19,"Lindsay","6-1",217],[20,"Atoka (1)","6-3",208]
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
      panel.innerHTML = '<div class="section-heading"><p class="eyebrow">OSSAA RANKINGS · CLASS 3A</p><h2>' + (girls ? "GIRLS" : "BOYS") + ' BASKETBALL TOP 20</h2><p>2026–27 · Week 1 · Published December 14, 2026</p></div>' +
        '<section class="stat-team"><h3>Class 3A rankings</h3><p class="source-note">' + (girls ? 'Lincoln Christian is No. 3.' : 'Lincoln Christian is not listed in the top 20.') + ' Rank and points are from Dec. 14. W–L checked Dec. 21 as shown by OSSAA. ' + (girls ? 'Lincoln is 4–2 against varsity opponents. OSSAA includes the Dale JV win in its 5–2 record.' : 'Dale includes Ardmore JV and a repeated Kingston result.') + ' Numbers in parentheses are first-place votes.</p><div class="table-wrap"><table><thead><tr><th scope="col">Rank</th><th scope="col">School</th><th scope="col">W–L</th><th scope="col">Points</th></tr></thead><tbody>' +
        rows.map(function(r){return '<tr' + (r[1].indexOf("Lincoln Christian") === 0 ? ' style="font-weight:700"' : '') + '><td>' + r[0] + '</td><td>' + escapeHtml(r[1]) + '</td><td>' + escapeHtml(r[2]) + '</td><td>' + r[3] + '</td></tr>';}).join("") +
        '</tbody></table></div><p class="source-note">Snapshot of the official poll; this table does not update automatically. <a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">View the latest OSSAA rankings ↗</a></p></section>';
      return true;
    }
  };
}());
