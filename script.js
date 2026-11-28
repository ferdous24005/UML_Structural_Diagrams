document.addEventListener('DOMContentLoaded', () => {
  mermaid.initialize({startOnLoad:true,theme:'base',securityLevel:'loose',themeVariables:{primaryColor:'#edf5fc',primaryTextColor:'#20364a',primaryBorderColor:'#245783',lineColor:'#45657f',secondaryColor:'#f5f8fb',tertiaryColor:'#fff',fontFamily:'Inter, Arial, sans-serif'}});
  const tabs=[...document.querySelectorAll('.nav-tab')];
  const pages=[...document.querySelectorAll('.diagram-page')];
  tabs.forEach(tab=>tab.addEventListener('click',()=>{
    tabs.forEach(t=>{t.classList.toggle('active',t===tab);t.setAttribute('aria-selected',String(t===tab));});
    pages.forEach(page=>page.classList.toggle('active',page.id===tab.dataset.target));
    window.scrollTo({top:document.querySelector('.diagram-nav').offsetTop-10,behavior:'smooth'});
  }));

  const modal=document.getElementById('zoomModal');
  const zoomContent=document.getElementById('zoomContent');
  document.querySelectorAll('.zoom-btn').forEach(button=>button.addEventListener('click',()=>{
    const frame=button.closest('.content-card').querySelector('.diagram-frame');
    const svg=frame.querySelector('svg');
    if(!svg) return;
    zoomContent.innerHTML='';
    const clone=svg.cloneNode(true);
    clone.removeAttribute('height'); clone.style.maxWidth='none';
    zoomContent.appendChild(clone);
    modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
  }));
  function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow='';zoomContent.innerHTML='';}
  document.getElementById('closeZoom').addEventListener('click',closeModal);
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
});