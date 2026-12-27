'use strict'
const endpoint = 'https://script.google.com/macros/s/AKfycbzb5RGCqC_OI_U7r2OdMteA1aklFrfmgZ5v6MMFgtzM09-CREJuN21aYCIulKSOZng/exec'
const $ = selector => document.querySelector(selector)
const form = $('form'), group = form.elements.group, day = form.elements.day
const submit = $('form button'), statusLine = $('[role=status]')
const sync = () => {
  day.disabled = day.parentElement.hidden = group.value === '4'
}
group.onchange = sync
document.querySelectorAll('[data-group]').forEach(link => link.onclick = () => {
  if(link.dataset.group) group.value = link.dataset.group
  sync()
})
sync()
const started = Date.now()
let ticket, expires=0
function prepare(){
  if(!ticket || Date.now()>expires){
    expires=Date.now()+540000
    ticket=fetch(endpoint+'?t='+Date.now(),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
      .then(r=>r.json()).then(async result=>{
        if(!result.id) throw Error()
        await new Promise(resolve=>setTimeout(resolve,1050))
        return result.id
      }).catch(()=>{ticket=null;return null})
  }
  return ticket
}
form.addEventListener('focusin',()=>{if(!sending)prepare()})
if(endpoint){
  submit.textContent = submit.dataset.send + ' ↗'
  statusLine.textContent = ''
}
let sending=false,widget,token='',loading=false
const box=document.createElement('div')
const lang=document.documentElement.lang
const warning={en:'Verification unavailable. Reload the page or contact us on WhatsApp.',pt:'Verificação indisponível. Recarregue a página ou contacte-nos por WhatsApp.',ru:'Проверка недоступна. Обновите страницу или напишите нам в WhatsApp.'}[lang]
const message=document.createElement('small')
message.setAttribute('aria-live','polite')
submit.before(box,message)
function unavailable(){
  token=''
  submit.disabled=true
  message.textContent=warning
}
function loadCheck(){
  if(loading)return
  loading=true
  const api=document.createElement('script')
  api.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  api.onerror=unavailable
  api.onload=()=>{
    widget=window.turnstile.render(box,{
      sitekey:'0x4AAAAAAHEcMdHm4Qes2aXH',action:'trial',language:lang,
      size:box.clientWidth<300?'compact':'flexible',theme:'light',
      'response-field':false,
      callback:value=>{token=value;message.textContent='';submit.disabled=sending},
      'expired-callback':()=>{token='';submit.disabled=true},
      'error-callback':()=>{unavailable();return true}
    })
  }
  document.head.append(api)
  setTimeout(()=>{if(!token && !sending && !statusLine.textContent)unavailable()},25000)
}
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadCheck()}
  },{rootMargin:'350px'})
  observer.observe(form)
}else loadCheck()
form.addEventListener('focusin',loadCheck,{once:true})
form.onsubmit = async event => {
  event.preventDefault()
  const data = new URLSearchParams(new FormData(form))
  if(data.get('website') || submit.disabled || !token || sending) return
  sending=true
  data.set('cf-turnstile-response',token)
  const body = [group.selectedOptions[0].textContent,day.disabled?'':day.selectedOptions[0].textContent,data.get('email')].filter(Boolean).join('\n')
  if(!endpoint){
    location.href = 'mailto:robokittens.space@gmail.com?subject=RoboKittens%20Trial&body='+encodeURIComponent(body)
    return
  }
  data.set('lang',document.documentElement.lang)
  data.set('elapsed',Date.now()-started)
  submit.disabled = true
  statusLine.textContent = '…'
  try {
    const nonce=await prepare()
    if(!nonce)throw Error()
    data.set('nonce',nonce)
    data.set('elapsed',Date.now()-started)
    ticket=null
    const res = await fetch(endpoint,{method:'POST',body:data,credentials:'omit',signal:AbortSignal.timeout(20000)})
    if(!res.ok || !(await res.json()).ok) throw Error()
    statusLine.textContent = statusLine.dataset.ok
    form.reset()
    sync()
  } catch {
    statusLine.textContent = statusLine.dataset.error
  } finally {
    sending=false
    token=''
    submit.disabled=true
    window.turnstile.reset(widget)
  }
}
const rail = $('.rail'), toggle = $('#pause'), pause = toggle.textContent
fetch('gallery.json').then(r=>r.json()).then(files=>{
  const paths=files.filter(path=>/^\/photos\/[^/]+\.(jpe?g|png|webp)$/i.test(path))
  if(!paths.length)return
  const images=paths.map(path=>{
    const img=new Image()
    img.className='photo'
    img.style.background='none'
    img.style.objectFit='cover'
    img.alt='RoboKittens Space'
    img.loading='lazy'
    img.src='photos/'+encodeURIComponent(path.slice(8))
    return img
  })
  rail.replaceChildren(...images)
  if(images.length===2 || images.length===3){
    for(const image of images)rail.append(image.cloneNode())
  }
  $('.caption').firstChild.textContent='RoboKittens Space · Gaia'
  rail.style.justifyContent=images.length===1?'center':'start'
  toggle.hidden=images.length===1
  if(images.length===1)images[0].style.width='min(100%,520px)'
  if(images.length===2)rail.classList.add('two')
}).catch(()=>{})
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
function update(){toggle.textContent = playing?pause:toggle.dataset.play}
toggle.onclick = () => {playing=!playing;update()}
update()
setInterval(async () => {
  if(!playing || document.hidden || rail.matches(':hover') || rail.children.length<2) return
  const item = rail.firstElementChild
  const dx = item.offsetWidth + 16
  const movement = [...rail.children].map(photo=>photo.animate([{transform:'translateX(0)'},{transform:'translateX(-'+dx+'px)'}],{duration:760,easing:'ease-in-out',fill:'forwards'}))
  await Promise.all(movement.map(a=>a.finished))
  if(item.parentNode===rail)rail.append(item)
  movement.forEach(a=>a.cancel())
},4200)
$('[data-map]').onclick = function(){
  const map = document.createElement('iframe')
  map.title = 'Google Maps · RoboKittens'
  map.src = this.dataset.map
  map.referrerPolicy = 'no-referrer-when-downgrade'
  this.replaceWith(map)
}
const id='G-44Y69THMG3'
function analytics(){
  if(location.hostname !== 'robokittens.space' || window.dataLayer) return
  window.dataLayer=[]
  function gtag(){window.dataLayer.push(arguments)}
  gtag('js',new Date())
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false})
  const script=document.createElement('script')
  script.src='https://www.googletagmanager.com/gtag/js?id='+id
  document.head.append(script)
}
function consent(allow){
  try{localStorage.setItem('rkStats',String(allow))}catch{}
  window['ga-disable-'+id]=!allow
  if(allow) analytics()
  $('details').open=false
}
$('#yes').onclick=()=>consent(true)
$('#no').onclick=()=>consent(false)
try{if(localStorage.getItem('rkStats')==='true') analytics()}catch{}
