/* VOXORA AI — Esha voice + chat, languages, enquiry */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const API="https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";
const WA="917975511818", EMAIL="lakshmiabhi0469@gmail.com";
let lang=localStorage.getItem("voxora-lang")||"en-IN";
let history=[], busy=false, voiceOn=false, muted=false, recognition=null, session=0;
const GREET={"en-IN":"Hi! I am Esha from VOXORA AI. Tell me about your business — clinic, salon, shop or something else?",
"hi-IN":"नमस्ते! मैं VOXORA AI से ईशा हूँ। अपने बिज़नेस के बारे में बताइए — क्लिनिक, सैलून, दुकान या कुछ और?",
"kn-IN":"ನಮಸ್ಕಾರ! ನಾನು VOXORA AI ನಿಂದ ಈಶಾ. ನಿಮ್ಮ ವ್ಯವಹಾರದ ಬಗ್ಗೆ ಹೇಳಿ — ಕ್ಲಿನಿಕ್, ಸಲೂನ್, ಅಂಗಡಿ ಅಥವಾ ಬೇರೆ?",
"te-IN":"నమస్తే! నేను VOXORA AI నుండి ఈషా. మీ వ్యాపారం గురించి చెప్పండి — క్లినిక్, సెలూన్, దుకాణం లేదా మరేదైనా?",
"ta-IN":"வணக்கம்! நான் VOXORA AI இல் இருந்து ஈஷா. உங்கள் வணிகத்தைப் பற்றி சொல்லுங்கள் — கிளினிக், சலூன், கடை அல்லது வேறு?"};
const FALLBACK={"en-IN":"Thanks! To help you best, tell me: what service do you need, your budget, and your timeline? Then send the enquiry below and we will reply on WhatsApp.",
"hi-IN":"धन्यवाद! बेहतर मदद के लिए बताइए: आपको कौन-सी सेवा चाहिए, आपका बजट और समय-सीमा क्या है? फिर नीचे enquiry भेजिए, हम WhatsApp पर जवाब देंगे।",
"kn-IN":"ಧನ್ಯವಾದಗಳು! ನಿಮಗೆ ಯಾವ ಸೇವೆ ಬೇಕು, ನಿಮ್ಮ ಬಜೆಟ್ ಮತ್ತು ಸಮಯ ಎಷ್ಟು ಎಂದು ಹೇಳಿ. ನಂತರ ಕೆಳಗೆ enquiry ಕಳುಹಿಸಿ, ನಾವು WhatsApp ನಲ್ಲಿ ಉತ್ತರಿಸುತ್ತೇವೆ.",
"te-IN":"ధన్యవాదాలు! మీకు ఏ సేవ కావాలి, మీ బడ్జెట్ మరియు టైమ్‌లైన్ చెప్పండి. తర్వాత కింద enquiry పంపండి, మేము WhatsApp లో జవాబిస్తాము.",
"ta-IN":"நன்றி! உங்களுக்கு என்ன சேவை வேண்டும், உங்கள் பட்ஜெட் மற்றும் காலக்கெடு சொல்லுங்கள். பிறகு கீழே enquiry அனுப்புங்கள், WhatsApp இல் பதிலளிப்போம்."};
function addMsg(text,type){const box=$("chatMessages");if(!box)return null;
 const d=document.createElement("div");d.className="message "+type;d.textContent=text;
 box.appendChild(d);box.scrollTop=box.scrollHeight;return d;}
function setStatus(t,active){$("voiceStatus").textContent=t;
 $("voicePanel").classList.toggle("active",!!active);}
function pickVoice(){if(!("speechSynthesis" in window))return null;
 const vs=speechSynthesis.getVoices();
 return vs.find(v=>v.lang===lang)||vs.find(v=>v.lang&&v.lang.startsWith(lang.slice(0,2)))||null;}
function speak(text,done){if(muted||!("speechSynthesis" in window)){done&&done();return;}
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text.replace(/[*_#`>]/g,"").slice(0,600));
 u.lang=lang;u.rate=.98;const v=pickVoice();if(v)u.voice=v;
 setStatus("Esha is speaking…",true);
 u.onend=u.onerror=()=>{done&&done();};
 speechSynthesis.speak(u);}
async function send(message){
 message=(message||"").trim();if(!message||busy)return null;
 busy=true;addMsg(message,"user");$("chatInput").value="";
 const loading=addMsg("Esha is thinking…","bot");
 let reply=null;
 try{const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({message:message,history:history.slice(-20),language:lang})});
  if(!r.ok)throw new Error(r.status);
  const d=await r.json();reply=d.reply||d.response||d.text||d.message;
  if(typeof reply!=="string"||!reply.trim())throw new Error("bad reply");
 }catch(e){reply=FALLBACK[lang]||FALLBACK["en-IN"];}
 loading.textContent=reply;
 history.push({role:"user",text:message},{role:"model",text:reply});
 history=history.slice(-20);busy=false;
 $("chatMessages").scrollTop=$("chatMessages").scrollHeight;
 return reply;}
$("chatForm").addEventListener("submit",async e=>{e.preventDefault();
 const reply=await send($("chatInput").value);
 if(reply&&voiceOn)speak(reply,listen);});
document.querySelectorAll(".chip").forEach(c=>c.addEventListener("click",async()=>{
 const reply=await send(c.textContent);if(reply&&voiceOn)speak(reply,listen);}));
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(){if(!voiceOn||busy||!recognition)return;
 try{setStatus("Listening… speak now",true);recognition.lang=lang;recognition.start();}
 catch(e){}}
if(SR){recognition=new SR();recognition.continuous=false;recognition.interimResults=false;
 recognition.onresult=async e=>{const t=e.results[e.results.length-1][0].transcript.trim();
  const cur=session;const reply=await send(t);
  if(reply&&voiceOn&&cur===session)speak(reply,listen);};
 recognition.onerror=e=>{if(e.error==="not-allowed"){stopVoice();
  setStatus("Microphone permission denied. Typing works fully.");}};
 recognition.onend=()=>{if(voiceOn&&!busy&&!(window.speechSynthesis&&speechSynthesis.speaking))
  setTimeout(listen,800);};}
function startVoice(){if(!SR){setStatus("Voice needs Chrome. Typing works fully here.");return;}
 voiceOn=true;session++;$("startBtn").disabled=true;$("endBtn").disabled=false;
 const greet=GREET[lang]||GREET["en-IN"];addMsg(greet,"bot");speak(greet,listen);}
function stopVoice(){voiceOn=false;session++;
 if("speechSynthesis" in window)speechSynthesis.cancel();
 if(recognition){try{recognition.abort();}catch(e){}}
 $("startBtn").disabled=false;$("endBtn").disabled=true;setStatus("Conversation ended");}
$("startBtn").addEventListener("click",startVoice);
$("endBtn").addEventListener("click",stopVoice);
$("muteBtn").addEventListener("click",()=>{muted=!muted;
 $("muteBtn").textContent=muted?"Unmute":"Mute";
 if(muted&&"speechSynthesis" in window)speechSynthesis.cancel();});
document.querySelectorAll(".lang").forEach(b=>{
 if(b.dataset.lang===lang){document.querySelectorAll(".lang").forEach(x=>x.classList.remove("active"));b.classList.add("active");}
 b.addEventListener("click",()=>{lang=b.dataset.lang;localStorage.setItem("voxora-lang",lang);
  document.querySelectorAll(".lang").forEach(x=>x.classList.toggle("active",x===b));
  addMsg(GREET[lang],"bot");setStatus("Esha will listen and reply in "+b.textContent);});});
function enquiryText(){const n=$("clientName").value.trim(),e=$("clientEmail").value.trim(),
 s=$("service").value,b=$("budget").value,t=$("timeline").value,m=$("clientMessage").value.trim();
 return{service:s,text:"Hello VOXORA AI, I have a project enquiry.\n\nName: "+n+"\nEmail: "+e+
 "\nService: "+s+"\nBudget: "+(b||"Not specified")+"\nTimeline: "+(t||"Not specified")+
 "\n\nProject details:\n"+m};}
$("enquiryForm").addEventListener("submit",e=>{e.preventDefault();const q=enquiryText();
 window.open("https://wa.me/"+WA+"?text="+encodeURIComponent(q.text),"_blank","noopener");
 $("formStatus").textContent="Opening WhatsApp with your enquiry ready to send.";});
$("emailBtn").addEventListener("click",()=>{if(!$("enquiryForm").reportValidity())return;
 const q=enquiryText();location.href="mailto:"+EMAIL+"?subject="+
 encodeURIComponent("VOXORA AI Project Enquiry - "+q.service)+"&body="+encodeURIComponent(q.text);});
addMsg(GREET[lang]||GREET["en-IN"],"bot");
})();
