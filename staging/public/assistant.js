(function () {
  if (document.getElementById('assistant-launch')) return;
  var box = document.createElement('section'); box.id = 'assistant-panel'; box.hidden = true;
  box.setAttribute('style','position:fixed;right:12px;bottom:88px;z-index:100000;width:min(380px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#17212d;border:1px solid #bbb;border-radius:12px;padding:16px;box-shadow:0 8px 30px #0004;font:15px system-ui');
  box.innerHTML = '<h2 style="margin:0 0 8px">Ask the Desk</h2><p><strong>Test only:</strong> No AI, web research, or desk updates are active.</p><p id="assistant-context"></p><label for="assistant-request">Your request</label><textarea id="assistant-request" rows="3" maxlength="2000" style="box-sizing:border-box;width:100%"></textarea><button id="assistant-send" type="button">Test request</button><p id="assistant-result" role="status"></p>';
  var btn = document.createElement('button'); btn.id = 'assistant-launch'; btn.textContent = 'Ask the Desk'; btn.setAttribute('style','position:fixed;right:12px;bottom:48px;z-index:100001;background:#85142d;color:#fff;border:0;border-radius:8px;padding:10px 16px');
  function context() { return window.LincolnAssistantContext ? window.LincolnAssistantContext() : null; }
  btn.onclick = function () { box.hidden = !box.hidden; var c=context(); box.querySelector('#assistant-context').textContent = c ? c.sport+' · '+c.opponent+' · '+c.date+' · '+c.tab : 'Select a game first.'; };
  box.querySelector('#assistant-send').onclick = async function () {
    var result=box.querySelector('#assistant-result'); result.textContent='Checking request…';
    try { var me=await fetch('/api/me',{credentials:'same-origin'}); if (!me.ok) throw new Error('Please sign in again.'); var m=await me.json();
      var r=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','x-csrf-token':m.csrf},body:JSON.stringify({request:box.querySelector('#assistant-request').value,context:context()})}); var d=await r.json(); if(!r.ok)throw new Error(d.error||'Unable to check request.'); result.textContent=d.message;
    } catch(e) {result.textContent=e.message;}
  };
  document.body.appendChild(box); document.body.appendChild(btn);
})();
