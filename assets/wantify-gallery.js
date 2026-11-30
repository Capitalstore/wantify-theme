class WantifyGallery extends HTMLElement {
  connectedCallback() {
    this.life = new AbortController();
    const track = this.querySelector('.wf-track');
    this.addEventListener('click', event => {
      const play = event.target.closest('[data-demo]');
      if (play) {
        this.show(play.dataset.demo);
        const video = [...this.querySelectorAll('[data-media]')].find(el => el.dataset.media === play.dataset.demo)?.querySelector('video');
        video?.play().catch(() => {});
      }
      const step = event.target.closest('[data-gallery-step]');
      if (step) {
        const frames = [...this.querySelectorAll('[data-media]')];
        const index = frames.findIndex(frame => frame.dataset.media === this.current);
        this.show(frames[(Math.max(0, index) + Number(step.dataset.galleryStep) + frames.length) % frames.length].dataset.media);
      }
      const thumb = event.target.closest('[data-thumb]');
      if (thumb) {
        event.preventDefault();
        this.show(thumb.dataset.thumb);
      }
      const magnify = event.target.closest('[data-magnify]');
      if (magnify) {
        const pane = this.querySelector('[data-enlarged]');
        const enlarged = pane.classList.toggle('wf-magnified');
        magnify.setAttribute('aria-pressed', String(enlarged));
        pane.scrollTo((pane.scrollWidth - pane.clientWidth) / 2, (pane.scrollHeight - pane.clientHeight) / 2);
      }
      const opener = event.target.closest('[data-zoom]');
      if (opener) {
        const image = new Image();
        image.src = opener.dataset.zoom;
        image.alt = opener.querySelector('img').alt;
        const pane = this.querySelector('[data-enlarged]');
        pane.classList.remove('wf-magnified');
        this.querySelector('[data-magnify]').setAttribute('aria-pressed', 'false');
        pane.replaceChildren(image);
        this.querySelector('dialog').showModal();
      }
    }, { signal: this.life.signal });
    this.observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) { target.querySelector('video')?.pause(); continue; }
        this.current = target.dataset.media;
        const counter = this.querySelector('[data-frame]');
        if (counter) counter.textContent = String([...this.querySelectorAll('[data-media]')].indexOf(target) + 1);
        for (const link of this.querySelectorAll('[data-thumb]')) {
          if (link.dataset.thumb === target.dataset.media) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
      }
    }, { root: track, threshold: 0.6 });
    this.querySelectorAll('[data-media]').forEach(slide => this.observer.observe(slide));
  }
  show(id) {
    const slide = [...this.querySelectorAll('[data-media]')].find(el => el.dataset.media === id);
    if (!slide) return;
    const track = slide.parentElement;
    track.scrollTo({ left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: 'instant' });
  }
  disconnectedCallback() { this.life.abort(); this.observer.disconnect(); }
}

if (!customElements.get('wantify-gallery')) customElements.define('wantify-gallery', WantifyGallery);
