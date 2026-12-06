(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {brand, packages, improvements, metrics} = JSON.parse($('site-data').textContent);
  $('measurement-period-note').textContent = improvements.periodNote;
  if (metrics.growth) {
    const badge = document.createElement('p');
    badge.className = 'growth-badge';
    badge.textContent = `${metrics.growth.platform} · +${new Intl.NumberFormat('tr-TR').format(metrics.growth.netFollowers)} net yeni takipçi · ${metrics.growth.period}`;
    $('platforms').before(badge);
  }
  $('audience-positioning').textContent = improvements.audiencePositioning;

  // Thumbnail requests are eager even in a currently hidden category. Decoding
  // also runs on category activation in showcase.js, without replacing src.
  const floating = $('whatsapp-floating');
  const protectedAreas = [...document.querySelectorAll('.hero-visual, #reels, #iletisim, .footer')];
  let scheduled = false;
  function avoidContent() {
    scheduled = false;
    const a = floating.getBoundingClientRect();
    const collides = protectedAreas.some(node => {
      const b = node.getBoundingClientRect();
      return a.left < b.right + 12 && a.right > b.left - 12 && a.top < b.bottom + 12 && a.bottom > b.top - 12;
    });
    floating.classList.toggle('content-collision', collides);
  }
  function schedulePosition() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(avoidContent); }
  }
  window.addEventListener('scroll', schedulePosition, {passive:true});
  window.addEventListener('resize', schedulePosition, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(schedulePosition).observe(document.body);
  document.fonts.ready.then(schedulePosition);
  schedulePosition();

  const pilot = new URL(brand.whatsapp);
  pilot.search = '';
  pilot.searchParams.set('text', 'Merhaba, Maç Ritmi Digital Media Kit sitenizi inceledim. İlk iş birliğine özel tek seferlik Pilot Kampanya hakkında bilgi ve fiyat teklifi almak istiyorum.');
  Object.assign($('pilot-quote'), {href:pilot.href, target:'_blank', rel:'noopener noreferrer'});
  $('pilot-quote').addEventListener('click', () => document.dispatchEvent(new CustomEvent('macritmi:packages', {detail:{name:'package_whatsapp_click',parameters:{package_name:'Pilot Kampanya',source_section:'pilot_campaign',platform:'whatsapp'}}})));

  function make(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  // No third-party request is made until the visitor explicitly starts a clip.
  for (const clip of improvements.clips) {
    const card = make('article', null, 'video-clip');
    card.append(make('p',clip.id,'eyebrow'),make('h3',clip.title));
    if (!clip.url) {
      card.append(make('p','Video bağlantısı hazırlanıyor.','muted'),make('small',clip.pending,'pending-data'));
    } else {
      const url = new URL(clip.url);
      const stage = make('div',null,'clip-stage');
      const play = make('button','Videoyu Oynat','button secondary');
      play.type = 'button';
      play.addEventListener('click', () => {
        let media;
        if (clip.type === 'youtube') {
          const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).at(-1);
          if (!/^[\w-]{11}$/.test(id)) return;
          media = document.createElement('iframe');
          media.src = `https://www.youtube-nocookie.com/embed/${id}`;
          media.title = clip.title;
          media.allow = 'encrypted-media; fullscreen; picture-in-picture';
          media.allowFullscreen = true;
          media.referrerPolicy = 'strict-origin-when-cross-origin';
        } else {
          media = document.createElement('video');
          media.src = url.href;
          media.controls = true;
          media.playsInline = true;
          media.preload = 'metadata';
          media.setAttribute('aria-label',clip.title);
        }
        stage.replaceChildren(media);
        media.tabIndex = 0;
        media.focus();
      }, {once:true});
      stage.append(play);card.append(stage);
    }
    $('video-clips').append(card);
  }

  const form = $('corporate-form');
  for (const text of [...packages.items.map(p=>`${p.name} — ${p.subtitle}`),'Pilot Kampanya','Markaya Özel Teklif / Henüz Karar Vermedim']) {
    const option = make('option',text);option.value=text;form.elements.package.append(option);
  }
  const recipient = $('form-recipient');recipient.href=`mailto:${brand.email}`;recipient.textContent=brand.email;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const body = `Merhaba, Maç Ritmi için kurumsal sunum ve teklif talep ediyorum.\n\nAd Soyad: ${fields.get('fullName').trim()}\nMarka / Ajans: ${fields.get('company').trim()}\nE-posta: ${fields.get('email').trim()}\nİlgilenilen Paket: ${fields.get('package')}\n\nKısa Not:\n${fields.get('note').trim()}`;
    $('form-draft').value = body;
    $('form-fallback').hidden = false;
    $('form-status').textContent = 'Talep metni hazırlandı. Gönderim tamamlanmadı; e-posta uygulamanızda kontrol edip gönderin. Uygulama açılmazsa aşağıdaki metni kullanın.';
    const mail = document.createElement('a');
    mail.href = `mailto:${brand.email}?subject=${encodeURIComponent('Maç Ritmi — Kurumsal Sunum / Teklif Talebi')}&body=${encodeURIComponent(body)}`;
    mail.click();
  });
  $('copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('form-draft').value);
      $('form-status').textContent = 'Talep metni kopyalandı. E-postanıza yapıştırıp gönderebilirsiniz.';
    } catch {
      $('form-draft').focus();$('form-draft').select();
      $('form-status').textContent = 'Talep metni seçildi. Cihazınızın kopyalama komutunu kullanabilirsiniz.';
    }
  });
})();
