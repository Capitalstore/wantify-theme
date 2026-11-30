import { buildOrder, createCheckout, unitPrice, validQuantity } from './wantify-order.js';

class WantifyGallery extends HTMLElement {
  connectedCallback() {
    this.life = new AbortController();
    const track = this.querySelector('.wf-track');
    this.addEventListener('click', event => {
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

class WantifyPurchase extends HTMLElement {
  connectedCallback() {
    this.life = new AbortController();
    this.variantPending = false;
    this.busy = false;
    this.quote = null;
    this.copy = JSON.parse(this.find('[data-i18n]').textContent);
    this.fmt = new Intl.NumberFormat(this.dataset.language, { style: 'currency', currency: this.dataset.currency });
    this.form = this.find('[data-purchase-form]');
    this.qty = this.find('[data-quantity][type=number]');
    this.stepper = this.find('.wf-quantity');
    this.main = this.readMain(this);
    const listen = (target, event, handler) => target.addEventListener(event, handler, { signal: this.life.signal });
    listen(this, 'change', event => {
      if (event.target.matches('[data-option]')) {
        this.resolveVariant({ option_values: [...this.querySelectorAll('[data-option]:checked, select[data-option]')].map(el => el.value).join(',') });
        return;
      }
      if (event.target.matches('[data-offer][value="single"]')) this.qty.value = String(this.main.min);
      if (event.target.matches('.wf-offer select')) event.target.closest('.wf-offer').querySelector('[data-offer]').checked = true;
      this.changed();
    });
    listen(this.qty, 'input', () => this.changed());
    listen(this.form, 'submit', event => { event.preventDefault(); this.buy(); });
    listen(this, 'click', event => {
      if (event.target.closest('[data-sticky-buy]')) this.buy();
      if (event.target.closest('[data-cart-add]')) this.buy('cart');
      if (event.target.closest('[data-open-guide]')) this.find('.wf-guide').showModal();
      if (event.target.closest('[data-close-guide]')) this.find('.wf-guide').close();
      const step = event.target.closest('[data-step]');
      if (step && !this.busy && !this.variantPending) {
        if (Number(step.dataset.step) > 0) this.qty.stepUp();
        else this.qty.stepDown();
        this.changed();
      }
      if (event.target.closest('[data-variant-retry]') && this.lastQuery) this.resolveVariant(this.lastQuery);
    });
    listen(window, 'pageshow', event => {
      if (event.persisted) { this.busy = false; this.changed(); }
    });
    this.render();
    this.setupSticky();
    // During a theme-editor replacement the child upgrades after its parent connects.
    queueMicrotask(() => {
      if (this.isConnected && this.main.media) this.find('wantify-gallery')?.show(this.main.media);
    });
  }
  disconnectedCallback() {
    this.life.abort();
    this.resolving?.abort();
    this.checkoutRequest?.abort();
    this.stickyObserver?.disconnect();
    cancelAnimationFrame(this.stickyFrame);
    document.body.classList.remove('wf-sticky-visible');
  }
  find(selector) { return this.querySelector(selector); }
  readMain(root) { return JSON.parse(root.querySelector('[data-main-variant]').textContent); }
  money(amount) { return this.fmt.format(amount / 100); }
  selectedVariant(select) { return JSON.parse((select.selectedOptions[0] || select.options[0]).dataset.variant); }
  changed() { this.quote = null; this.message(''); this.render(); }

  selection(input = this.find('[data-offer]:checked')) {
    const pack = input?.dataset.kind === 'pack';
    const merchandise = pack ? this.selectedVariant(input.closest('.wf-offer').querySelector('select')) : this.main;
    let quantity = Number(this.qty.value);
    if (pack) quantity = 1;
    else if (input?.dataset.kind === 'units') quantity = Number(input.dataset.quantity);
    return { pack, merchandise, quantity };
  }
  get state() {
    const { merchandise, quantity, pack } = this.selection();
    const toggle = this.find('[data-upsell]');
    const extra = toggle?.checked ? this.selectedVariant(this.find('.wf-extra select')) : null;
    const order = buildOrder(merchandise, quantity, extra);
    if (!pack && this.dataset.sellingPlan === 'true') order.valid = false;
    if (!pack && this.variantFailed) order.valid = false;
    return { ...order, offer: this.find('[data-offer]:checked')?.value || 'single', variantId: merchandise.id, quantity, upsell: Boolean(extra) };
  }
  selectOffer(id) {
    if (this.busy || this.variantPending) return false;
    const choice = [...this.querySelectorAll('[data-offer]')].find(input => input.value === id && !input.disabled);
    if (!choice) return false;
    choice.checked = true;
    if (id === 'single') this.qty.value = String(this.main.min);
    this.changed(); return true;
  }
  setQuantity(value) {
    if (this.busy || this.variantPending || !Number.isSafeInteger(value) || this.stepper.dataset.custom === 'false') return false;
    this.selectOffer('single'); this.qty.value = String(value); this.changed(); return true;
  }
  setUpsell(selected) {
    const toggle = this.find('[data-upsell]');
    if (!toggle || this.busy || this.variantPending || (selected && toggle.disabled)) return false;
    toggle.checked = Boolean(selected); this.changed(); return true;
  }
  setVariant(id) {
    if (!/^\d+$/.test(String(id)) || this.busy) return Promise.resolve(false);
    return this.resolveVariant({ variant: String(id) });
  }
  async resolveVariant(query) {
    this.resolving?.abort();
    const request = new AbortController();
    this.resolving = request;
    this.lastQuery = query;
    this.variantPending = true; this.quote = null; this.message(this.copy.resolving); this.render();
    const url = new URL(window.location.href);
    url.searchParams.delete('option_values'); url.searchParams.delete('variant');
    url.searchParams.set('section_id', this.dataset.section);
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value));
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error();
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const options = html.querySelector('[data-options]');
      const variant = this.readMain(html);
      if (request.signal.aborted) return false;
      if (query.variant && variant.id !== query.variant) throw new Error();
      const focusValue = document.activeElement?.matches('[data-option]') ? document.activeElement.value : null;
      this.find('[data-options]').replaceWith(options);
      if (focusValue) [...options.querySelectorAll('[data-option]')].find(input => input.value === focusValue)?.focus({ preventScroll: true });
      this.main = variant;
      if (!validQuantity(variant, Number(this.qty.value))) this.qty.value = String(variant.min);
      if (variant.media) this.find('wantify-gallery')?.show(variant.media);
      this.variantFailed = false;
      const address = new URL(location.href);
      address.searchParams.delete('option_values'); address.searchParams.delete('variant');
      if (variant.id) address.searchParams.set('variant', variant.id);
      history.replaceState(history.state, '', address);
      this.message('');
      return true;
    } catch (error) {
      if (!request.signal.aborted) {
        this.variantFailed = true;
        this.message(this.copy.load_failed);
        const retry = document.createElement('button');
        retry.type = 'button'; retry.dataset.variantRetry = ''; retry.textContent = this.copy.retry;
        this.find('[data-status]').append(' ', retry);
      }
      return false;
    } finally {
      if (!request.signal.aborted) { this.variantPending = false; this.render(); }
    }
  }
  render() {
    const chosen = this.find('[data-offer]:checked');
    const { pack, merchandise, quantity } = this.selection(chosen);
    this.find('[data-options]').hidden = pack;
    this.stepper.hidden = Boolean(chosen?.dataset.kind) || this.stepper.dataset.custom === 'false';
    this.qty.disabled = this.stepper.hidden || this.busy;
    this.qty.min = String(this.main.min); this.qty.step = String(this.main.step);
    const caps = [this.main.max, this.main.stock].filter(x => x != null);
    if (caps.length) this.qty.max = String(Math.min(...caps)); else this.qty.removeAttribute('max');
    for (const step of this.stepper.querySelectorAll('[data-step]')) {
      const value = Number(this.qty.value) + Number(step.dataset.step) * this.main.step;
      step.disabled = this.busy || this.variantPending || !validQuantity(this.main, value);
    }
    const amount = unitPrice(merchandise, quantity) * quantity;
    const basis = Math.max(merchandise.compare, merchandise.price) * quantity;
    this.find('[data-price]').textContent = merchandise.id && quantity > 0 ? this.money(amount) : '—';
    this.priceNote('[data-compare]', basis > amount ? this.money(basis) : '');
    this.priceNote('[data-saving]', basis > amount ? this.copy.save + ' ' + Math.round((basis - amount) / basis * 100) + '%' : '');
    for (const card of this.querySelectorAll('.wf-offer')) {
      const input = card.querySelector('[data-offer]');
      const item = this.selection(input);
      const n = input.value === 'single' ? this.main.min : item.quantity;
      const cost = unitPrice(item.merchandise, n) * n;
      const compare = Math.max(item.merchandise.compare, item.merchandise.price) * n;
      input.disabled = !validQuantity(item.merchandise, n) || (!item.pack && this.dataset.sellingPlan === 'true');
      card.querySelector('[data-card-price]').textContent = input.disabled ? this.copy.unavailable : this.money(cost);
      const del = card.querySelector('[data-card-compare]');
      if (del) { del.hidden = !this.find('[data-compare]') || compare <= cost || input.disabled; del.textContent = this.money(compare); }
      const saving = card.querySelector('[data-card-saving]');
      saving.textContent = '';
      if (this.dataset.savings === 'true' && compare > cost && !input.disabled) {
        const money = this.money(compare - cost);
        const percent = Math.round((compare - cost) / compare * 100) + '%';
        const formats = { amount: money, percentage: percent, both: money + ' (' + percent + ')' };
        saving.textContent = this.copy.save + ' ' + (formats[this.dataset.offerSavings] || money);
      }
    }
    const toggle = this.find('[data-upsell]');
    if (toggle) {
      const extra = this.selectedVariant(this.find('.wf-extra select'));
      toggle.disabled = !validQuantity(extra, 1);
      if (toggle.disabled) toggle.checked = false;
      this.find('[data-extra-price]').textContent = toggle.disabled ? this.copy.unavailable : this.money(extra.price);
      this.priceNote('[data-extra-compare]', this.find('[data-compare]') && extra.compare > extra.price ? this.money(extra.compare) : '');
    }
    const order = this.state;
    const total = this.quote?.subtotal ?? order.subtotal;
    this.find('[data-total]').textContent = order.valid ? this.money(total) + ' ' + this.dataset.currency : '—';
    const primary = this.dataset.actions === 'cart' ? this.dataset.cartLabel : this.dataset.buyLabel;
    const label = this.busy ? (this.pendingAction === 'cart' ? this.copy.adding : this.copy.opening) : this.variantPending ? this.copy.updating : !order.valid ? this.copy.selection :
      this.quote ? this.copy.continue_at + ' ' + this.money(total) : primary;
    this.find('[data-button-text]').textContent = label;
    this.find('[data-buy]').disabled = !order.valid || this.busy || this.variantPending;
    const secondary = this.find('[data-cart-add]');
    if (secondary) secondary.disabled = this.find('[data-buy]').disabled;
    this.find('[data-controls]').disabled = this.busy;
    this.form.setAttribute('aria-busy', String(this.busy || this.variantPending));
    const bar = this.find('[data-sticky]');
    if (bar) {
      bar.querySelector('strong').textContent = this.find('[data-total]').textContent;
      const btn = bar.querySelector('button'); btn.disabled = this.find('[data-buy]').disabled; btn.textContent = label;
    }
    this.dispatchEvent(new CustomEvent('wantify:change', { bubbles: true, detail: { ...order, subtotal: total, currency: this.dataset.currency } }));
  }
  priceNote(selector, text) {
    const element = this.find(selector);
    if (element) { element.hidden = !text; element.textContent = text; }
  }
  message(text) { this.find('[data-status]').textContent = text; }
  setupSticky() {
    const bar = this.find('[data-sticky]');
    if (!bar) return;
    const mobile = matchMedia('(max-width: 849px)');
    const target = this.find('[data-buy]');
    const update = () => {
      this.stickyFrame = null;
      const box = target.getBoundingClientRect();
      const above = box.bottom <= 0;
      const outside = box.top < 0 || box.bottom > window.innerHeight;
      const visible = mobile.matches && (bar.dataset.mode === 'outside' ? outside : above);
      bar.hidden = !visible;
      document.body.classList.toggle('wf-sticky-visible', visible);
    };
    const schedule = () => {
      if (this.stickyFrame == null) this.stickyFrame = requestAnimationFrame(update);
    };
    const options = { passive: true, signal: this.life.signal };
    window.addEventListener('scroll', schedule, options);
    window.addEventListener('resize', schedule, options);
    this.stickyObserver = new ResizeObserver(schedule);
    this.stickyObserver.observe(this);
    update();
  }
  async buy(action = this.dataset.actions === 'cart' ? 'cart' : 'checkout') {
    if (action === 'cart' && !['both','cart'].includes(this.dataset.actions)) return;
    if (this.busy || this.variantPending || !this.state.valid || !this.form.reportValidity()) return;
    if (window.Shopify?.designMode) { this.message(this.copy.editor); return; }
    this.pendingAction = action; this.busy = true; this.message(''); this.render();
    const request = new AbortController();
    this.checkoutRequest = request;
    const timeout = setTimeout(() => request.abort(), 18000);
    let navigating = false;
    try {
      const order = this.state;
      if (action === 'cart') {
        const items = order.lines.map(line => ({ id: line.merchandiseId.split('/').pop(), quantity: line.quantity }));
        const response = await fetch(this.dataset.addUrl, {
          method: 'POST', credentials: 'same-origin', signal: request.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items })
        });
        const result = await response.json();
        if (!response.ok || result.status || !Array.isArray(result.items)) throw new Error(result.description || this.copy.cart_error);
        if (!this.isConnected) return;
        location.assign(this.dataset.cartUrl);
        navigating = true;
        return;
      }
      const checkout = this.quote || await createCheckout(order, this.dataset.country, this.dataset.language, this.dataset.currency, request.signal, this.copy);
      if (!this.isConnected) return;
      if (!this.quote && checkout.subtotal !== order.subtotal) {
        this.quote = checkout;
        this.message(this.copy.changed.replace('[amount]', this.money(checkout.subtotal)));
        this.find('[data-status]').scrollIntoView({ block: 'center' });
        return;
      }
      location.assign(checkout.url);
      navigating = true;
    } catch (error) {
      this.message(error.name === 'AbortError' ? this.copy.timeout : error.message);
      if (action === 'cart') {
        const link = document.createElement('a');
        link.href = this.dataset.cartUrl;
        link.textContent = this.dataset.viewCart;
        this.find('[data-status]').append(' ', link);
      }
      if (this.isConnected) this.find('[data-status]').scrollIntoView({ block: 'center' });
    } finally {
      clearTimeout(timeout);
      if (!navigating && this.isConnected) { this.busy = false; this.render(); }
    }
  }
}

if (!customElements.get('wantify-gallery')) customElements.define('wantify-gallery', WantifyGallery);
if (!customElements.get('wantify-purchase')) customElements.define('wantify-purchase', WantifyPurchase);
document.addEventListener('click', event => {
  const action = event.target.closest('[data-wantify-action]');
  const purchase = document.querySelector('wantify-purchase');
  if (!action || !purchase) return;
  if (action.dataset.wantifyAction === 'buy') { event.preventDefault(); purchase.buy(); }
  if (action.dataset.wantifyAction === 'choose') {
    event.preventDefault();
    const choices = purchase.querySelector('#wantify-choices');
    choices.focus({ preventScroll: true }); choices.scrollIntoView({ block: 'start' });
  }
});
