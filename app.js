
(() => {
const $ = id => document.getElementById(id);

const store = {
  get(k, fallback=[]) {
    try {
      return JSON.parse(localStorage.getItem("dd_"+k)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(k,v) {
    localStorage.setItem("dd_"+k, JSON.stringify(v));
  }
};

let accounts = store.get("accounts");
let contents = store.get("contents");
let latestResult = null;
let sb = null;
let session = null;

const titles = {
  dashboard:"Dashboard",
  accounts:"Akun TikTok",
  creator:"AI Content Creator",
  library:"Konten Saya",
  monetization:"Monetisasi",
  settings:"Pengaturan"
};

function toast(msg) {
  const t=$("toast");
  t.textContent=msg;
  t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),2600);
}

function escapeHtml(s="") {
  return String(s).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  }[c]));
}

function navigate(page) {
  document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));
  $("page-"+page).classList.add("active");
  document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.page===page));
  $("page-title").textContent=titles[page];
  document.querySelector(".sidebar").classList.remove("open");
  if(page==="dashboard")renderStats();
  if(page==="accounts")renderAccounts();
  if(page==="library")renderLibrary();
}

document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));

$("menu-btn").onclick=()=>document.querySelector(".sidebar").classList.toggle("open");

function renderStats() {
  $("stat-accounts").textContent=accounts.length;
  $("stat-content").textContent=contents.length;
  $("stat-ready").textContent=contents.filter(c=>["Draft","Terjadwal","Siap diposting"].includes(c.status)).length;
}

function renderAccounts() {
  const root=$("accounts-list");
  root.innerHTML=accounts.length?accounts.map((a,i)=>`
    <div class="list-card">
      <div class="quick-icon">◎</div>
      <div class="list-main">
        <b>${escapeHtml(a.name)}</b>
        <small>${escapeHtml(a.handle)} · ${escapeHtml(a.niche||"Niche belum diisi")}</small>
      </div>
      <button data-delete-account="${i}">Hapus</button>
    </div>`).join(""):`<div class="empty">Belum ada akun. Tekan “Tambah akun” untuk mulai.</div>`;

  root.querySelectorAll("[data-delete-account]").forEach(b=>b.onclick=()=>{
    accounts.splice(+b.dataset.deleteAccount,1);
    store.set("accounts",accounts);
    renderAccounts();
    renderStats();
  });
}

function renderLibrary() {
  const root=$("library-list");
  root.innerHTML=contents.length?contents.slice().reverse().map((c,i)=>`
    <div class="list-card">
      <div class="quick-icon">▤</div>
      <div class="list-main">
        <b>${escapeHtml(c.title)}</b>
        <small>${escapeHtml(c.niche)} · ${escapeHtml(c.duration)} · ${escapeHtml(c.status)}</small>
      </div>
      <button data-open="${contents.length-1-i}">Lihat</button>
      <button data-delete="${contents.length-1-i}">Hapus</button>
    </div>`).join(""):`<div class="empty">Belum ada konten. Bikin konten pertama lewat AI Content Creator.</div>`;

  root.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{
    contents.splice(+b.dataset.delete,1);
    store.set("contents",contents);
    renderLibrary();
    renderStats();
  });

  root.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{
    const c=contents[+b.dataset.open];
    latestResult=c;
    $("result-title").textContent=c.title;
    $("result-body").innerHTML=renderResult(c);
    $("result-wrap").classList.remove("hidden");
    navigate("creator");
  });
}

$("add-account").onclick=()=> $("account-dialog").showModal();

$("account-form").addEventListener("submit",e=>{
  e.preventDefault();
  accounts.push({
    name:$("account-name").value.trim(),
    handle:$("account-handle").value.trim(),
    niche:$("account-niche").value.trim()
  });
  store.set("accounts",accounts);
  $("account-dialog").close();
  e.target.reset();
  renderAccounts();
  renderStats();
  toast("Akun ditambahkan");
});

function buildPrompt() {
  return `Kamu adalah creative strategist TikTok Indonesia.
Buat paket konten yang siap diproduksi berdasarkan data berikut.

Topik/produk: ${$("topic").value}
Niche: ${$("niche").value}
Durasi: ${$("duration").value}
Gaya: ${$("tone").value}
Catatan: ${$("extra").value}

Balas dalam bahasa Indonesia dengan format JSON valid saja, tanpa markdown, dengan properti:
title, hook, script, shot_list (array 4-6 adegan), voiceover, caption, hashtags (array), thumbnail_prompt, video_prompt, CTA.

Jangan membuat klaim manfaat/hasil produk yang tidak diberikan. Script harus cocok dengan durasi.`;
}

function fallbackContent() {
  const topic=$("topic").value.trim();
  return {
    title:`Ide TikTok: ${topic}`,
    hook:`"Eh, lu pernah kepikiran soal ${topic}?"`,
    script:`[PEMBUKA] Tarik perhatian penonton tentang ${topic}.
[ISI] Jelaskan masalah atau cerita utama dengan gaya ${$("tone").value.toLowerCase()}.
[PENUTUP] Ajak penonton berkomentar atau mencari tahu lebih lanjut.`,
    shot_list:[
      "Close-up pembuka dengan ekspresi kuat",
      "Tampilkan konteks/topik",
      "Perlihatkan detail utama",
      "Akhiri dengan CTA ke kamera"
    ],
    voiceover:"Gunakan suara natural, tempo cepat, dan artikulasi jelas.",
    caption:`Ngomongin ${topic}. Menurut lu gimana?`,
    hashtags:["#fyp","#tiktokindonesia","#kontenkreator"],
    thumbnail_prompt:`Thumbnail vertikal TikTok tentang ${topic}, teks besar dan kontras, visual menarik.`,
    video_prompt:`Video vertikal 9:16 tentang ${topic}, gaya ${$("tone").value}, pacing cepat, subtitle bahasa Indonesia.`,
    CTA:"Tulis pendapat lu di komentar!"
  };
}

function renderResult(c) {
  const fields=[
    ["HOOK",c.hook],
    ["SCRIPT",c.script],
    ["SHOT LIST",(c.shot_list||[]).map((x,i)=>`${i+1}. ${x}`).join("\n")],
    ["VOICE OVER",c.voiceover],
    ["CAPTION",c.caption],
    ["HASHTAG",(c.hashtags||[]).join(" ")],
    ["PROMPT THUMBNAIL",c.thumbnail_prompt],
    ["PROMPT VIDEO",c.video_prompt],
    ["CTA",c.CTA||c.cta]
  ];

  return fields.filter(x=>x[1]).map(x=>`
    <div class="result-block">
      <h4>${escapeHtml(x[0])}</h4>
      <p>${escapeHtml(x[1])}</p>
    </div>`).join("");
}

$("generate-btn").onclick=async()=>{
  const topic=$("topic").value.trim();

  if(!topic) {
    toast("Isi topik atau produk dulu");
    return;
  }

  if(!sb) {
    toast("Hubungkan Supabase dulu di Pengaturan");
    $("ai-status").textContent="Supabase belum terhubung. Simpan Project URL dan anon/publishable key terlebih dahulu.";
    return;
  }

  const btn=$("generate-btn");
  btn.disabled=true;
  btn.textContent="✦ Sedang membuat...";
  $("ai-status").textContent="Menghubungi AI melalui Supabase...";
  $("result-wrap").classList.add("hidden");

  try {
    const durationValue=parseInt($("duration").value,10)||30;

    const {data,error}=await sb.functions.invoke("quick-responder",{
      body:{
        topic,
        style:$("tone").value,
        audience:$("niche").value+"; "+$("extra").value.trim(),
        duration:durationValue
      }
    });

    if(error) throw error;

    if(!data || data.success!==true) {
      throw new Error(data?.details || data?.error || "Edge Function tidak mengembalikan hasil yang valid.");
    }

    if(typeof data.content!=="string" || !data.content.trim()) {
      throw new Error("AI tidak mengembalikan konten. Coba lagi.");
    }

    let contentData;

    try {
      const cleaned=data.content.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
      contentData=JSON.parse(cleaned);
    } catch {
      contentData={
        title:"Paket konten: "+topic,
        script:data.content.trim()
      };
    }

    if(typeof contentData==="string") {
      contentData={title:"Paket konten: "+topic,script:contentData};
    }

    latestResult={
      ...contentData,
      title:contentData.title||"Paket konten: "+topic,
      niche:$("niche").value,
      duration:$("duration").value,
      status:"Draft",
      created_at:new Date().toISOString()
    };

    $("result-title").textContent=latestResult.title;
    $("result-body").innerHTML=renderResult(latestResult);
    $("result-wrap").classList.remove("hidden");
    $("ai-status").textContent="Berhasil! Konten dibuat oleh AI melalui quick-responder.";
    toast("Konten AI berhasil dibuat");

  } catch(e) {
    const message=(e?.message||"Terjadi kesalahan").slice(0,220);
    $("ai-status").textContent="Gagal membuat konten: "+message;
    toast("Generate gagal. Periksa konfigurasi Supabase.");

  } finally {
    btn.disabled=false;
    btn.textContent="✦ Generate paket konten AI";
  }
};

$("save-content").onclick=()=>{
  if(!latestResult)return;
  contents.push(latestResult);
  store.set("contents",contents);
  renderStats();
  toast("Konten tersimpan di library");
};

function config() {
  return {
    url:localStorage.getItem("dd_sb_url")||"",
    key:localStorage.getItem("dd_sb_key")||""
  };
}

async function connect() {
  const c=config();

  if(!c.url||!c.key) {
    $("connection-label").textContent="Mode lokal / demo";
    return false;
  }

  if(!window.supabase) {
    $("cloud-status").textContent="Library Supabase belum termuat. Periksa koneksi internet.";
    return false;
  }

  try {
    sb=window.supabase.createClient(c.url,c.key);
    $("connection-label").textContent="Cloud configured";
    $("stat-mode").textContent="Cloud terkonfigurasi";
    $("cloud-status").textContent="Supabase berhasil dikonfigurasi. Silakan daftar atau login.";
    return true;
  } catch(e) {
    $("cloud-status").textContent=e.message;
    return false;
  }
}

$("connect-cloud").onclick=async()=>{
  localStorage.setItem("dd_sb_url",$("supabase-url").value.trim());
  localStorage.setItem("dd_sb_key",$("supabase-key").value.trim());
  await connect();
  toast("Konfigurasi cloud disimpan");
};

$("signup").onclick=async()=>{
  if(!sb) {
    toast("Hubungkan Supabase dulu");
    return;
  }

  const {data,error}=await sb.auth.signUp({
    email:$("auth-email").value,
    password:$("auth-password").value
  });

  $("auth-status").textContent=error?error.message:"Pendaftaran dikirim. Cek email jika verifikasi diaktifkan.";
  session=data.session;
};

$("login").onclick=async()=>{
  if(!sb) {
    toast("Hubungkan Supabase dulu");
    return;
  }

  const {data,error}=await sb.auth.signInWithPassword({
    email:$("auth-email").value,
    password:$("auth-password").value
  });

  $("auth-status").textContent=error?error.message:"Login berhasil.";
  session=data.session;
};

$("logout").onclick=async()=>{
  if(sb)await sb.auth.signOut();
  session=null;
  $("auth-status").textContent="Logout berhasil.";
};

async function init() {
  const c=config();
  $("supabase-url").value=c.url;
  $("supabase-key").value=c.key;
  await connect();
  renderStats();
  renderAccounts();
  renderLibrary();

  if("serviceWorker"in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
}

$("create-video-btn").onclick = async () => {
  const btn = $("create-video-btn");
  const status = $("video-status");
  const preview = $("video-preview");
  const download = $("download-video");

  if (!latestResult || !latestResult.script) {
    status.textContent = "Buat paket konten AI terlebih dahulu.";
    return;
  }

  if (!window.MediaRecorder ||
      !HTMLCanvasElement.prototype.captureStream) {
    status.textContent = "Browser belum mendukung pembuatan video.";
    return;
  }

  btn.disabled = true;
  status.textContent = "Sedang membuat video...";

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 1280;

    const ctx = canvas.getContext("2d");

    const shots = Array.isArray(latestResult.shot_list)
      ? latestResult.shot_list
      : [];

    const scenes = [
      latestResult.title || "Video TikTok",
      ...shots,
      latestResult.script,
      latestResult.caption || "Follow untuk konten berikutnya!"
    ].filter(Boolean).map(String);

    const duration = Math.min(
      60,
      Math.max(10, Number(latestResult.duration) || 30)
    );

    const stream = canvas.captureStream(24);

    const mime = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ].find(type => MediaRecorder.isTypeSupported(type));

    const recorder = new MediaRecorder(
      stream,
      mime ? { mimeType: mime } : {}
    );

    const chunks = [];
    const start = performance.now();

    function drawText(text, x, y, maxWidth, lineHeight) {
      const words = text.split(" ");
      let line = "";
      let row = 0;

      for (const word of words) {
        const test = line ? line + " " + word : word;

        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, y + row * lineHeight);
          line = word;
          row++;
        } else {
          line = test;
        }
      }

      if (line) {
        ctx.fillText(line, x, y + row * lineHeight);
      }
    }

    function render() {
      const elapsed = (performance.now() - start) / 1000;
      const index = Math.min(
        scenes.length - 1,
        Math.floor(elapsed / (duration / scenes.length))
      );

      const gradient = ctx.createLinearGradient(0, 0, 720, 1280);
      gradient.addColorStop(0, "#171044");
      gradient.addColorStop(1, "#111827");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 720, 1280);

      ctx.fillStyle = "#a78bfa";
      ctx.font = "bold 30px Arial";
      ctx.fillText("DE-DEN AI STUDIO", 55, 100);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 48px Arial";

      drawText(
        scenes[index],
        55,
        390,
        610,
        65
      );

      ctx.fillStyle = "#c4b5fd";
      ctx.font = "28px Arial";
      ctx.fillText("Follow untuk video berikutnya!", 55, 1120);

      ctx.fillStyle = "#7c3aed";
      ctx.fillRect(55, 1190, 610, 10);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(
        55,
        1190,
        610 * Math.min(1, elapsed / duration),
        10
      );

      if (elapsed < duration) {
        requestAnimationFrame(render);
      } else {
        recorder.stop();
      }
    }

    recorder.ondataavailable = event => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);

      preview.src = url;
      download.href = url;
      download.hidden = false;

      status.textContent = "Video berhasil dibuat! Siap diputar dan diunduh.";

      btn.disabled = false;
      stream.getTracks().forEach(track => track.stop());
    };

    recorder.onerror = () => {
      status.textContent = "Gagal merekam video.";
      btn.disabled = false;
      stream.getTracks().forEach(track => track.stop());
    };

    recorder.start(250);
    render();

  } catch (error) {
    status.textContent = "Error: " + error.message;
    btn.disabled = false;
  }
};

init();
})();
