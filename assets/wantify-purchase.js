import { buildOrder, createCheckout, unitPrice, validQuantity } from './wantify-order.js';

class WantifyGallery extends HTMLElement {
  connectedCallback() {
    this.life = new AbortController();
    const track = this.querySelector('.wf-track');
    this.addEventListener('click', event => {
      const thumb = event.target.closest('[data-thumb]');
      if (thumb) {
        event.preventDefault();
        this.show(thumb.dataset.thumb);
      }
      const opener = event.target.closest('[data-zoom]');
      if (opener) {
        const image = new Image();
        image.src = opener.dataset.zoom;
        image.alt = opener.querySelector('img').alt;
        this.querySelector('[data-enlarged]').replaceChildren(image);
        this.querySelector('dialog').showModal();
      }
    }, { signal: this.life.signal });
    this.observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) { target.querySelector('video')?.pause(); continue; }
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
    this.fmt = new Intl.NumberFormat(this.dataset.language, { style: 'currency', currency: this.dataset.currency });
    this.form = this.find('form');
    this.qty = this.find('input[type="number"]');
    this.main = this.readMain(this);
    const listen = (target, event, handler) => target.addEventListener(event, handler, { signal: this.life.signal });
    listen(this, 'change', event => {
      if (event.target.matches('[data-option]')) {
        this.resolveVariant({ option_values: [...this.querySelectorAll('[data-option]:checked')].map(el => el.value).join(',') });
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
      if (event.target.closest('[data-variant-retry]') && this.lastQuery) this.resolveVariant(this.lastQuery);
    });
    listen(window, 'pageshow', event => {
      if (event.persisted) { this.busy = false; this.changed(); }
    });
    this.render();
    this.setupSticky();
    if (this.main.media) this.find('wantify-gallery')?.show(this.main.media);
  }
  disconnectedCallback() {
    this.life.abort();
    this.resolving?.abort();
    this.checkoutRequest?.abort();
    this.stickyObserver?.disconnect();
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
    if (this.busy || this.variantPending || !Number.isSafeInteger(value) || this.qty.closest('label').dataset.custom === 'false') return false;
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
    this.variantPending = true; this.quote = null; this.message('Updating selection…'); this.render();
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
      if (focusValue) [...options.querySelectorAll('input')].find(input => input.value === focusValue)?.focus({ preventScroll: true });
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
        this.message('Could not load this selection.');
        const retry = document.createElement('button');
        retry.type = 'button'; retry.dataset.variantRetry = ''; retry.textContent = 'Try again';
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
    this.qty.closest('label').hidden = Boolean(chosen?.dataset.kind) || this.qty.closest('label').dataset.custom === 'false';
    this.qty.disabled = this.qty.closest('label').hidden;
    this.qty.min = String(this.main.min); this.qty.step = String(this.main.step);
    const caps = [this.main.max, this.main.stock].filter(x => x != null);
    if (caps.length) this.qty.max = String(Math.min(...caps)); else this.qty.removeAttribute('max');
    const amount = unitPrice(merchandise, quantity) * quantity;
    const basis = merchandise.compare * quantity;
    this.find('[data-price]').textContent = merchandise.id && quantity > 0 ? this.money(amount) : '—';
    this.priceNote('[data-compare]', basis > amount ? this.money(basis) : '');
    this.priceNote('[data-saving]', basis > amount ? 'Save ' + Math.round((basis - amount) / basis * 100) + '%' : '');
    for (const card of this.querySelectorAll('.wf-offer')) {
      const input = card.querySelector('[data-offer]');
      const item = this.selection(input);
      const n = input.value === 'single' ? this.main.min : item.quantity;
      const cost = unitPrice(item.merchandise, n) * n;
      const compare = item.merchandise.compare * n;
      input.disabled = !validQuantity(item.merchandise, n) || (!item.pack && this.dataset.sellingPlan === 'true');
      card.querySelector('[data-card-price]').textContent = input.disabled ? 'Unavailable' : this.money(cost);
      const del = card.querySelector('[data-card-compare]');
      if (del) { del.hidden = !this.find('[data-compare]') || compare <= cost || input.disabled; del.textContent = this.money(compare); }
      card.querySelector('[data-card-saving]').textContent = this.dataset.savings === 'true' && compare > cost && !input.disabled ?
        'Save ' + this.money(compare - cost) + ' (' + Math.round((compare - cost) / compare * 100) + '%)' : '';
    }
    const toggle = this.find('[data-upsell]');
    if (toggle) {
      const extra = this.selectedVariant(this.find('.wf-extra select'));
      toggle.disabled = !validQuantity(extra, 1);
      if (toggle.disabled) toggle.checked = false;
      this.find('[data-extra-price]').textContent = toggle.disabled ? 'Unavailable' : this.money(extra.price);
      this.priceNote('[data-extra-compare]', this.find('[data-compare]') && extra.compare > extra.price ? this.money(extra.compare) : '');
    }
    const order = this.state;
    const total = this.quote?.subtotal ?? order.subtotal;
    this.find('[data-total]').textContent = order.valid ? this.money(total) + ' ' + this.dataset.currency : '—';
    const label = this.busy ? 'Opening checkout…' : this.variantPending ? 'Updating…' : !order.valid ? 'Selection unavailable' :
      this.quote ? 'Continue at ' + this.money(total) : this.dataset.buyLabel;
    this.find('[data-button-text]').textContent = label;
    this.find('[data-buy]').disabled = !order.valid || this.busy || this.variantPending;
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
    this.stickyObserver = new IntersectionObserver(([entry]) => {
      bar.hidden = entry.isIntersecting || (bar.dataset.mode === 'after' && entry.boundingClientRect.bottom > 0);
      document.body.classList.toggle('wf-sticky-visible', !bar.hidden);
    });
    this.stickyObserver.observe(this.find('[data-buy]'));
  }
  async buy() {
    if (this.busy || this.variantPending || !this.state.valid || !this.form.reportValidity()) return;
    if (window.Shopify?.designMode) { this.message('Checkout is available on the storefront preview.'); return; }
    this.busy = true; this.message(''); this.render();
    const request = new AbortController();
    this.checkoutRequest = request;
    const timeout = setTimeout(() => request.abort(), 18000);
    let navigating = false;
    try {
      const order = this.state;
      const checkout = this.quote || await createCheckout(order, this.dataset.country, this.dataset.language, this.dataset.currency, request.signal);
      if (!this.isConnected) return;
      if (!this.quote && checkout.subtotal !== order.subtotal) {
        this.quote = checkout;
        this.message('Shopify updated your subtotal to ' + this.money(checkout.subtotal) + '. Review it and press Continue to confirm.');
        this.find('[data-status]').scrollIntoView({ block: 'center' });
        return;
      }
      location.assign(checkout.url);
      navigating = true;
    } catch (error) {
      this.message(error.name === 'AbortError' ? 'Checkout timed out. Please try again.' : error.message);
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
