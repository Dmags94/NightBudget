'use strict';
/* NightBudget v1.5: browser-only Supabase Auth and per-user cloud budgets.
   Never embed a secret/service-role key in this file. */
(() => {
  const URL = 'https://qlevpvevqpjwuenhglmu.supabase.co';
  const KEY = 'sb_publishable_V9aXCFl79j9o3aaidiG99A_OB7SWs_I';
  const SESSION_KEY = 'nightbudget.auth.v1';
  const $ = id => document.getElementById(id);
  const gate = $('accountGate');
  let view = 'login', session = null, saveTimer = null, saving = Promise.resolve();
  let version = 0, lastSaved = 0, guestDraft = null, recovery = false;
  const status = text => { $('accountSyncStatus').textContent=text; };
  const message = (text, kind='error') => {
      const notice=$('accountAuthError');
      notice.textContent=text;
      notice.hidden=!text;
      notice.dataset.kind=kind;
      notice.setAttribute('role',kind==='error'?'alert':'status');
    };
    const REDIRECT = 'https://dmags94.github.io/NightBudget/';
    let busy=false;
    let authAttempt=0;
    function setBusy(value){
      busy=value;
      $('accountSubmit').disabled=value;
      $('accountSubmit').classList.toggle('is-busy',value);
      $('accountSubmit').textContent=value?'Please wait…':({login:'Sign in',register:'Create free account',guest:'Continue as guest',reset:'Send password reset',recover:'Save new password'})[view];
    }
    function friendlyError(err){
      if(!navigator.onLine)return 'You appear to be offline. Reconnect and try again.';
      const text=String(err?.message||'Something went wrong. Please try again.');
      if(/invalid login credentials/i.test(text))return 'Email or password not recognised. Please try again.';
      if(/email not confirmed/i.test(text))return 'Please verify your email before signing in.';
      if(/failed to fetch|networkerror/i.test(text))return 'Unable to connect. Check your connection and try again.';
      return text;
    }
  function remember(s) {
    session = s;
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  }
  function restore() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  }
  async function request(path, { method='GET', body, token=session?.access_token, extraHeaders={} }={}) {
    const headers = {apikey:KEY,...extraHeaders};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(URL+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
    const text = await response.text();
    let data;
    try { data=text?JSON.parse(text):null; } catch { data=null; }
    if (!response.ok) throw new Error(data?.msg || data?.error_description || data?.message || data?.error || `Request failed (${response.status})`);
    return data;
  }
  async function refresh() {
    if (!session?.refresh_token) throw Error('Your session has expired. Please sign in again.');
    const result=await request('/auth/v1/token?grant_type=refresh_token', {method:'POST',body:{refresh_token:session.refresh_token},token:null});
    remember({...result,user:result.user||session.user});
  }
  async function authorized(path,opts={}) {
    if(!session)throw Error('Please sign in.');
    if(session.expires_at && Date.now()/1000>session.expires_at-60)await refresh();
    try{return await request(path,opts);}catch(err){
      if (/401|jwt expired|invalid jwt/i.test(err.message)) { await refresh();return request(path,opts); }
      throw err;
    }
  }
  function activateGuest() {
    remember(null);setAccountMode('guest');resetBudgetInMemory();
    gate.hidden=true;status('Guest: not saved');$('accountIdentity').textContent='Guest';
    $('accountSettingsStatus').textContent='Guest mode: your changes disappear on refresh.';
    $('accountButton').textContent='Create account';$('accountSettingsButton').textContent='Create account';
    $('deleteAccountButton').hidden=true;$('accountChangePassword').hidden=true;
    window.openNightBudgetSetup?.();
  }
  function openGate(next='login') {setBusy(false);gate.hidden=false;setView(next);}
  function setView(next) {
    authAttempt++;view=next;setBusy(false);message('');recovery=false;
    $('accountAuthFields').hidden=next==='guest';
    $('accountPassword').required=next==='login'||next==='register';
    $('accountEmail').required=next==='login'||next==='register'||next==='reset';
    $('accountEmail').hidden=next==='recover';
    document.querySelector('label[for=accountEmail]').hidden=next==='recover';
    $('accountForgot').hidden=next!=='login';$('accountBack').hidden=next!=='reset'&&next!=='recover';
    $('accountPassword').autocomplete=(next==='register'||next==='recover')?'new-password':'current-password';
    $('accountSubmit').textContent=({login:'Sign in',register:'Create free account',guest:'Continue as guest',reset:'Send password reset',recover:'Save new password'})[next];
    if(next==='reset'||next==='recover'){$('accountAuthFields').hidden=false;$('accountPassword').parentElement.hidden=false;$('accountPassword').hidden=next==='reset';$('accountShowPassword').hidden=next==='reset';$('accountPassword').required=next==='recover';}
    else {$('accountPassword').hidden=false;$('accountShowPassword').hidden=false;}
    $('accountAuthHint').textContent=next==='guest'?'Nothing is saved in guest mode.':next==='register'?'Verify your email address before signing in.':next==='reset'?'We will email a password reset link.':next==='recover'?'Choose a new password with at least 8 characters.':'Your saved budget will load after signing in.';
    document.querySelectorAll('[data-auth-view]').forEach(b=>b.classList.toggle('active',b.dataset.authView===next));
  }
  async function loadCloudBudget(){
    const uid=session.user.id;
    const rows=await authorized(`/rest/v1/user_budgets?user_id=eq.${encodeURIComponent(uid)}&select=budget_data,updated_at`,{extraHeaders:{Accept:'application/json'}});
    return rows?.[0]?.budget_data||null;
  }
  function queueSave(){
    if(accountMode!=='signed-in'||!session)return;
    version++;
    status('Unsaved changes');
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{flush().catch(()=>{});},650);
  }
  async function flush(){
    if(accountMode!=='signed-in'||!session)return;
    clearTimeout(saveTimer);
    const id=session.user.id, revision=version;
    if(revision===lastSaved)return saving;
    const snapshot=getBudgetSnapshot();
    saving=saving.catch(()=>{}).then(async()=>{
      if(!session||session.user.id!==id||accountMode!=='signed-in')return;
      status('Saving…');
      try {
        await authorized('/rest/v1/user_budgets?on_conflict=user_id',{
          method:'POST',body:{user_id:id,budget_data:snapshot,updated_at:new Date().toISOString()},
          extraHeaders:{Prefer:'resolution=merge-duplicates,return=minimal'}
        });
        lastSaved=revision;
        status(version===revision?'Saved to cloud':'Unsaved changes');
      }catch(err){status('Save failed. Retry');throw err;}
    });
    return saving;
  }
  async function signedIn(s, {fromRecovery=false}={}) {
    if(!s?.access_token||!s?.user?.id)throw Error('Could not verify account session.');
    setAccountMode('locked');remember(s);status('Loading budget…');
    let cloud;
    try{cloud=await loadCloudBudget();}
    catch(err){status('Unable to load budget');throw err;}
    // Never upload a local budget automatically or overwrite a remote budget on sign-in.
    if(cloud)replaceBudgetState(cloud);
    else resetBudgetInMemory();
    setAccountMode('signed-in');setCloudSaveHook(queueSave);
    version=0;lastSaved=0;
    gate.hidden=true;
    $('setupWizard').hidden=true;
    $('accountIdentity').textContent=s.user.email||'Signed in';
    $('accountButton').textContent='Sign out';$('accountSettingsButton').textContent='Sign out';
    $('accountSettingsStatus').textContent='Signed in. Your budget is stored in your private Supabase account.';
    $('deleteAccountButton').textContent='Delete my account';$('deleteAccountButton').hidden=false;$('accountChangePassword').hidden=false;status('Cloud connected');
    if(!cloud){
      const legacy=getLegacyBudget();
      if(guestDraft || legacy){
        $('legacyImportTitle').textContent=guestDraft?'Save your guest budget?':'Found your previous budget';
        $('legacyImportModal').hidden=false;
      }else window.openNightBudgetSetup?.();
    }
    if(fromRecovery)openGate('recover');
  }
  async function signOut(){
    if(accountMode==='signed-in'){
      try{await flush();}catch{throw Error('Your latest changes have not saved. Please retry before signing out.');}
      try{await authorized('/auth/v1/logout',{method:'POST'});}catch{}
    }
    clearTimeout(saveTimer);remember(null);setAccountMode('locked');setCloudSaveHook(null);
    resetBudgetInMemory();status('');$('accountIdentity').textContent='';
    $('accountAuthForm').reset();
    $('accountPassword').type='password';
    $('accountShowPassword').textContent='Show';
    openGate('login');
  }
  async function handleSubmit(event){
    event.preventDefault();
    if(busy)return;
    const attempt=++authAttempt;
    const action=view;
    message('');setBusy(true);
    try{
      const email=$('accountEmail').value.trim();
      const password=$('accountPassword').value;
      if(action==='guest'){activateGuest();return;}
      if(action==='register'){
        if(password.length<8)throw Error('Use at least 8 characters.');
        if(accountMode==='guest')guestDraft=getBudgetSnapshot();
        const data=await request('/auth/v1/signup',{method:'POST',token:null,body:{email,password,email_redirect_to:REDIRECT}});
        if(attempt!==authAttempt)return;
        if(data?.access_token&&data?.user)await signedIn(data);
        else message('Check your email to verify your account. The link should return you to NightBudget.','success');
      }else if(action==='login'){
        if(accountMode==='guest')guestDraft=getBudgetSnapshot();
        const data=await request('/auth/v1/token?grant_type=password',{method:'POST',token:null,body:{email,password}});
        if(attempt!==authAttempt)return;
        data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);
        await signedIn(data);
      }else if(action==='reset'){
        await request('/auth/v1/recover',{method:'POST',token:null,body:{email,redirect_to:REDIRECT}});
        if(attempt===authAttempt)message('If that address has an account, a reset link will be sent.','success');
      }else if(action==='recover'){
        if(password.length<8)throw Error('Use at least 8 characters.');
        await authorized('/auth/v1/user',{method:'PUT',body:{password}});
        if(attempt===authAttempt){message('Password updated.','success');setTimeout(()=>{gate.hidden=true;},1000);}
      }
    }catch(err){
      if(attempt===authAttempt)message(friendlyError(err),'error');
    }finally{
      // Restore the internal flag AND the visual button, including after errors.
      if(attempt===authAttempt)setBusy(false);
    }
  }
  async function bootstrap(){
    // Supabase email verification and recovery links may include tokens in the fragment.
    const hash=new URLSearchParams(location.hash.replace(/^#/,''));
    const access=hash.get('access_token'),refreshToken=hash.get('refresh_token');
    const isRecovery=hash.get('type')==='recovery';
    if(access&&refreshToken){
      history.replaceState(null,'',location.pathname+location.search);
      const s={access_token:access,refresh_token:refreshToken,expires_at:Math.floor(Date.now()/1000)+Number(hash.get('expires_in')||3600)};
      try{s.user=await request('/auth/v1/user',{token:access});await signedIn(s,{fromRecovery:isRecovery});return;}
      catch(err){message(err.message);}
    }
    const stored=restore();
    if(stored){
      try{
        remember(stored);
        if(stored.expires_at&&Date.now()/1000>stored.expires_at-60)await refresh();
        const user=await authorized('/auth/v1/user');
        await signedIn({...session,user});return;
      }catch{remember(null);setAccountMode('locked');resetBudgetInMemory();}
    }
    openGate('login');
  }
  async function clearBudget(){
    if(!session||accountMode!=='signed-in')return;
    const uid=session.user.id;
    try{
      await authorized(`/rest/v1/user_budgets?user_id=eq.${encodeURIComponent(uid)}`,{method:'DELETE'});
      version=0;lastSaved=0;status('Cloud budget deleted');
    }catch(err){status('Delete failed');throw err;}
  }
  window.NightBudgetAccounts={clearBudget,flush};
  document.querySelectorAll('[data-auth-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.authView)));
  $('accountAuthForm').addEventListener('submit',handleSubmit);
    $('accountShowPassword').addEventListener('click',()=>{
      const input=$('accountPassword');
      const visible=input.type==='password';
      input.type=visible?'text':'password';
      $('accountShowPassword').textContent=visible?'Hide':'Show';
      $('accountShowPassword').setAttribute('aria-pressed',String(visible));
    });
    $('accountChangePassword').addEventListener('click',()=>{
      if(accountMode==='signed-in')openGate('recover');
    });
    window.addEventListener('online',()=>{
      if(accountMode==='signed-in'&&version!==lastSaved)flush().catch(()=>{});
    });
    window.addEventListener('offline',()=>{
      if(accountMode==='signed-in')status('Offline — changes waiting to save');
    });
  $('accountForgot').addEventListener('click',()=>setView('reset'));
  $('accountBack').addEventListener('click',()=>setView('login'));
  $('accountButton').addEventListener('click',()=>{
    if(accountMode==='signed-in')signOut().catch(err=>alert(err.message));
    else openGate('register');
  });
  $('accountSettingsButton').addEventListener('click',()=>{
    if(accountMode==='signed-in')signOut().catch(err=>alert(err.message));
    else openGate('register');
  });
  $('resetData').addEventListener('click',event=>{
    if(accountMode!=='signed-in')return;
    event.stopImmediatePropagation();
    confirm('Reset your saved budget?', 'This permanently deletes your saved cloud budget, but keeps your login account.',()=>{
      clearTimeout(saveTimer);
      saving=saving.catch(()=>{}).then(()=>clearBudget());
      saving.then(()=>{resetBudgetInMemory();status('Cloud budget deleted');}).catch(err=>alert(err.message));
    },'Delete budget');
  },true);
    $('deleteAccountButton').addEventListener('click',()=>{
      if(accountMode!=='signed-in'||!session)return;
      confirm('Permanently delete your account?',
        'This removes your login and saved budget. This cannot be undone. The secure deletion function must first be installed in Supabase.',
        async()=>{
          clearTimeout(saveTimer);
          try{
            // Only a security-definer server-side RPC may remove auth.users.
            // Never put an admin key in browser code.
            await authorized('/rest/v1/rpc/delete_my_nightbudget_account',{method:'POST',body:{}});
            remember(null);setAccountMode('locked');setCloudSaveHook(null);
            resetBudgetInMemory();status('');$('accountIdentity').textContent='';
            openGate('login');message('Your account was deleted.', 'success');
          }catch(err){
            alert('Account was NOT deleted. '+friendlyError(err)+' Check that the secure deletion function is installed.');
          }
        },'Delete account');
    });
  $('confirmLegacyImport').addEventListener('click',async()=>{
    const draft=guestDraft||getLegacyBudget();
    if(!draft)return;
    replaceBudgetState(draft);$('legacyImportModal').hidden=true;guestDraft=null;
    queueSave();try{await flush();}catch{status('Import not saved. Retry');}
    window.openNightBudgetSetup?.();
  });
  $('skipLegacyImport').addEventListener('click',()=>{
    guestDraft=null;$('legacyImportModal').hidden=true;window.openNightBudgetSetup?.();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && accountMode==='signed-in' && version!==lastSaved)flush().catch(()=>{});});
  // Never save guest budgets to browser storage or Supabase.
  bootstrap().catch(err=>{message(err.message);openGate('login');});
})();
