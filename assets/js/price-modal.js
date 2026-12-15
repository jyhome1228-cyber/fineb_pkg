(()=>{'use strict';
  const service=new URLSearchParams(location.search).get('service');
  const target=service==='same-day'?{page:'same-day-print.html',label:'당일 인쇄'}:service==='weekend'?{page:'weekend-print.html',label:'주말 인쇄'}:{page:'sample-price.html',label:'샘플 제작'};
  let overlay=null,previousFocus=null,previousOverflow='',inertElements=[];
  function close(proceed=false){
    if(!overlay)return;
    const current=overlay;overlay=null;current.remove();
    document.body.style.overflow=previousOverflow;
    inertElements.forEach(el=>el.inert=false);inertElements=[];
    if(proceed&&document.querySelector('#sample-form')){document.querySelector('#sample-form').scrollIntoView({behavior:'smooth',block:'start'});const heading=document.querySelector('#sample-form h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
    else if(previousFocus&&typeof previousFocus.focus==='function')previousFocus.focus({preventScroll:true});
  }
  function open(auto=false){
    if(overlay)return;
    previousFocus=auto?document.querySelector('[data-price-modal]'):document.activeElement;
    previousOverflow=document.body.style.overflow;
    overlay=document.createElement('div');
    overlay.className='fineb-price-overlay';
    overlay.setAttribute('role','presentation');
    overlay.innerHTML='<div class="fineb-price-dialog" role="dialog" aria-modal="true" aria-label="'+target.label+' 기준 단가표"><div class="fineb-price-modal-header"><div><small>FINE.B / SAMPLE PRICE</small><strong>'+target.label+' 단가표</strong></div><button type="button" class="fineb-price-close" aria-label="단가표 팝업 닫기">×</button></div><iframe class="fineb-price-frame" src="'+target.page+'?modal=1&v=20261215-rush2" title="파인비 '+target.label+' 단가표" loading="eager"></iframe><div class="fineb-price-modal-footer"><span>택배 배송비 무료 · 퀵서비스 지역별 착불</span><button type="button" class="fineb-price-confirm">'+(document.querySelector('#sample-form')?'단가 확인 · '+target.label+' 신청하기':'단가 확인 완료')+'</button></div></div>';
    document.body.appendChild(overlay);
    inertElements=[...document.querySelectorAll('body > header, body > main, body > footer')].filter(el=>!el.inert);inertElements.forEach(el=>el.inert=true);
    document.body.style.overflow='hidden';
    overlay.querySelector('.fineb-price-close').addEventListener('click',()=>close());
    overlay.querySelector('.fineb-price-confirm').addEventListener('click',()=>close(true));
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    overlay.querySelector('.fineb-price-close').focus();
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-price-modal]');
    if(!trigger)return;
    e.preventDefault();open();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay){e.preventDefault();close()}});
  window.addEventListener('message',e=>{if(overlay&&e.origin===location.origin&&e.source===overlay.querySelector('iframe').contentWindow&&e.data?.type==='fineb-price-close')close()});
  const style=document.createElement('style');
  style.textContent=`
  .fineb-price-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(11,28,47,.68);backdrop-filter:blur(7px)}
  .fineb-price-dialog{width:min(1060px,100%);height:min(850px,calc(100dvh - 48px));display:flex;flex-direction:column;overflow:hidden;border-radius:18px;background:#fff;box-shadow:0 28px 90px rgba(0,0,0,.27)}
  .fineb-price-modal-header{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 22px;border-bottom:1px solid #e3e8ee;background:#fff;flex-shrink:0}
  .fineb-price-modal-header>div{display:flex;flex-direction:column;gap:2px}
  .fineb-price-modal-header small{font-size:9px;font-weight:700;letter-spacing:.16em;color:#77889b}
  .fineb-price-modal-header strong{font-size:19px;color:#0a2240;line-height:1.3}
  .fineb-price-close{display:grid;place-items:center;width:39px;height:39px;flex-shrink:0;border:1px solid #dfe6ed;border-radius:50%;background:#fff;color:#102942;font-size:27px;line-height:1;cursor:pointer}
  .fineb-price-close:hover{background:#f0f4f8}
  .fineb-price-frame{display:block;width:100%;flex:1;min-height:0;border:0;background:#f6f8fb}
  .fineb-price-modal-footer{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-shrink:0;padding:12px 22px;border-top:1px solid #e3e8ee;background:#fff}.fineb-price-modal-footer span{font-size:12px;color:#0a2240;font-weight:700}.fineb-price-confirm{border:0;background:#0a2240;color:#fff;padding:13px 19px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.fineb-price-confirm:hover{background:#163c65}
  @media(max-width:720px){.fineb-price-overlay{padding:0;align-items:stretch}.fineb-price-dialog{width:100%;height:100dvh;max-height:none;border-radius:0}.fineb-price-modal-header{padding:12px 16px}.fineb-price-modal-header strong{font-size:17px}.fineb-price-modal-footer{flex-direction:column;align-items:stretch;gap:7px;padding:10px 16px max(10px,env(safe-area-inset-bottom));text-align:center}.fineb-price-confirm{width:100%}}
  `;
  document.head.appendChild(style);
  const autoOpen=()=>{if(document.querySelector('#sample-form'))open(true)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',autoOpen,{once:true});else autoOpen();
})();