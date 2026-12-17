(function () {
  "use strict";
  var polls = {
    "girls-basketball": [
      [1,"Washington (49)","6-0",1032],[2,"Sequoyah (Tahlequah) (2)","7-0",949],[3,"Lincoln Christian (1)","4-1",921],[4,"Dale","4-2",843],[5,"Anadarko (1)","6-1",708],[6,"Adair","4-1",682],[7,"Kingston","5-2",667],[7,"Millwood","4-2",667],[9,"Silo","5-1",598],[10,"Holland Hall","5-1",393],[11,"Valliant","6-1",387],[12,"Kiefer","4-1",368],[13,"Jones","4-1",346],[14,"Cascia Hall","4-2",321],[15,"Crossings Christian","4-2",270],[16,"Morris","6-1",265],[17,"Blackwell","5-2",225],[18,"Roland","2-1",209],[19,"Westville","6-2",189],[20,"Alva/Freedom","3-2",188]
    ],
    "boys-basketball": [
      [1,"Cascia Hall (40)","6-1",973],[2,"Crossings Christian (5)","6-0",926],[3,"Millwood (1)","2-2",808],[4,"Dale","6-1",737],[5,"Sequoyah (Tahlequah) (1)","6-1",718],[6,"Roland (1)","2-1",671],[7,"Community Christian","5-0",623],[8,"Casady","6-1",601],[9,"Chandler (1)","6-1",598],[10,"Holland Hall","4-2",575],[11,"Wyandotte (1)","5-0",499],[12,"Anadarko","6-1",464],[13,"Dickson (1)","6-1",414],[14,"Keys (Parkhill)","6-1",396],[15,"Chisholm","5-1",371],[16,"Kingston","5-2",331],[17,"Jones","4-1",253],[18,"Eufaula","2-4",223],[19,"Lindsay","5-1",217],[20,"Atoka (1)","6-1",208]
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
        '<section class="stat-team"><h3>Class 3A rankings</h3><p class="source-note">' + (girls ? 'Lincoln Christian is No. 3.' : 'Lincoln Christian is not listed in the top 20.') + ' Rank and points are from Dec. 14. W–L updated Dec. 17 as shown by OSSAA. ' + (girls ? 'Lincoln includes Dale JV in this record.' : 'Dale includes Ardmore JV and a repeated Kingston result.') + ' Numbers in parentheses are first-place votes.</p><div class="table-wrap"><table><thead><tr><th scope="col">Rank</th><th scope="col">School</th><th scope="col">W–L</th><th scope="col">Points</th></tr></thead><tbody>' +
        rows.map(function(r){return '<tr' + (r[1].indexOf("Lincoln Christian") === 0 ? ' style="font-weight:700"' : '') + '><td>' + r[0] + '</td><td>' + escapeHtml(r[1]) + '</td><td>' + escapeHtml(r[2]) + '</td><td>' + r[3] + '</td></tr>';}).join("") +
        '</tbody></table></div><p class="source-note">Snapshot of the official poll; this table does not update automatically. <a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">View the latest OSSAA rankings ↗</a></p></section>';
      return true;
    }
  };
}());
