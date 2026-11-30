import './wantify-gallery.js';
import { priceBundle, quoteOffer } from './wantify-bundle.js';

class WantifyLanding extends HTMLElement {
  find(selector) {
    return this.querySelector(selector);
  }
  all(selector) {
    return [...this.querySelectorAll(selector)];
  }
  connectedCallback() {
    this.life = new AbortController();
    this.market = {
      country: this.dataset.country,
      currency: this.dataset.currency,
      language: this.dataset.language,
    };
    this.money = new Intl.NumberFormat(this.market.language, {
      style: 'currency',
      currency: this.market.currency,
    });
    this.copy = JSON.parse(this.find('[data-copy]').textContent);
    this.main = JSON.parse(this.find('[data-base]').textContent);
    this.catalogue = new Map(
      JSON.parse(this.find('[data-catalogue]')?.textContent || '[]').map((v) => [v.id, v]),
    );
    this.slots = new Map();
    this.cards = this.all('[data-card]');
    this.quotes = new Map();
    const preferred = this.cards[Number(this.dataset.default) - 1];
    const initial =
      preferred && this.order(preferred).valid ? preferred : this.cards.find((c) => this.order(c).valid);
    if (initial) initial.querySelector('input').checked = true;
    this.addEventListener('change', (e) => this.change(e.target), { signal: this.life.signal });
    this.addEventListener(
      'input',
      (e) => {
        if (e.target.matches('[data-units]')) this.update();
      },
      { signal: this.life.signal },
    );
    this.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('[data-buy],[data-sticky-buy]')) this.buy();
        if (e.target.closest('[data-add-cart]')) this.buy('cart');
        if (e.target.closest('[data-retry]')) this.retry();
      },
      { signal: this.life.signal },
    );
    this.update();
    queueMicrotask(() => this.find('wantify-gallery')?.show(this.main.media));
    matchMedia('(min-width:850px)').addEventListener('change', () => this.update(), {
      signal: this.life.signal,
    });
    this.initSticky();
  }
  disconnectedCallback() {
    this.life.abort();
    this.lookup?.abort();
    this.resetSlots();
    this.resize?.disconnect();
    cancelAnimationFrame(this.frame);
    document.body.classList.remove('w3-bar-open');
  }
  cash(n) {
    return this.money.format(n / 100);
  }
  selected() {
    const group = this.find('.w3-block-bundles');
    return group && getComputedStyle(group).display !== 'none'
      ? group.querySelector('[data-offer]:checked')?.closest('[data-card]')
      : null;
  }
  extra() {
    const select = this.find('[data-extra-variant]');
    return this.find('[data-extra]')?.checked && select
      ? JSON.parse(select.selectedOptions[0].dataset.variant)
      : null;
  }
  order(card = this.selected(), extra = this.extra()) {
    const qty = card ? Number(card.dataset.count) : Number(this.find('[data-units]')?.value ?? this.main.min);
    if (!Number.isSafeInteger(qty) || qty < 1) return { valid: false };
    const picks = card ? [...card.querySelectorAll('[data-item],[data-slot]')] : [];
    const items = picks.length
      ? picks.map((el) => {
          if (el.matches('[data-item]')) return this.catalogue.get(el.value);
          return this.slots.has(el) ? this.slots.get(el).variant : this.main;
        })
      : [this.main];
    const order = priceBundle(
      items,
      extra,
      Number(card?.dataset.percent || 0),
      card?.dataset.code || '',
      picks.length ? 1 : qty,
    );
    if (this.dataset.sellingPlan === 'true') order.valid = false;
    return order;
  }
  quoteKey(o) {
    return JSON.stringify([o.lines, o.code, o.subtotal]);
  }
  verified(o) {
    if (!o.valid || !o.code) return;
    const key = this.quoteKey(o);
    if (!this.quotes.has(key)) {
      const entry = { pending: true };
      this.quotes.set(key, entry);
      quoteOffer(o, this.market, AbortSignal.any([this.life.signal, AbortSignal.timeout(15000)]), this.copy)
        .then(
          (q) => {
            entry.value = q;
          },
          (e) => {
            entry.error = e.name === 'TimeoutError' ? this.copy.network : e.message;
          },
        )
        .finally(() => {
          entry.pending = false;
          if (this.isConnected && !this.life.signal.aborted) this.update();
        });
    }
    return this.quotes.get(key);
  }
  change(target) {
    if (target.matches('[data-option]')) {
      const values = this.all('[data-option]:checked,select[data-option]').map((o) => o.value);
      this.resolve({ option_values: values.join(',') });
      return;
    }
    if (target.matches('[data-slot-option]')) {
      this.resolveSlot(target.closest('[data-slot]'));
      return;
    }
    this.message('');
    this.update();
  }
  resetSlots() {
    for (const entry of this.slots.values()) entry.request.abort();
    this.slots.clear();
  }
  async resolveSlot(slot) {
    this.slots.get(slot)?.request.abort();
    const request = new AbortController();
    const entry = { request, pending: true };
    this.slots.set(slot, entry);
    this.message('');
    this.update();
    const values = [...slot.querySelectorAll('select')].map((el) => el.value).join(',');
    try {
      const { next, doc } = await this.fetchVariant({ option_values: values }, request.signal);
      if (request.signal.aborted) return;
      const fresh = doc.querySelector('[data-slot]');
      if (!fresh) throw Error();
      const index = [...slot.querySelectorAll('select')].indexOf(document.activeElement);
      const controls = [...fresh.querySelectorAll('label')].map((el) => el.cloneNode(true));
      slot.querySelectorAll('label').forEach((el) => el.remove());
      slot.append(...controls);
      if (index >= 0) slot.querySelectorAll('select')[index]?.focus({ preventScroll: true });
      entry.variant = next;
      this.message('');
    } catch {
      entry.failed = true;
    } finally {
      if (!request.signal.aborted) {
        entry.pending = false;
        this.update();
      }
    }
  }
  async resolve(params) {
    this.lookup?.abort();
    const req = new AbortController();
    this.lookup = req;
    this.lastParams = params;
    this.loading = true;
    this.variantError = false;
    this.update();
    try {
      const { next, doc } = await this.fetchVariant(params, req.signal);
      const options = doc.querySelector('wf-landing [data-options]');
      if (!options && this.find('[data-options]')) throw Error();
      if (req.signal.aborted || !this.isConnected) return false;
      const focused = document.activeElement?.value;
      this.find('[data-options]')?.replaceWith(options);
      this.all('[data-option]')
        .find((o) => o.value === focused)
        ?.focus({ preventScroll: true });
      const freshSlot = doc.querySelector('[data-slot]');
      this.resetSlots();
      if (freshSlot) {
        for (const slot of this.all('[data-slot]')) {
          slot.querySelectorAll('label').forEach((el) => el.remove());
          slot.append(...[...freshSlot.querySelectorAll('label')].map((el) => el.cloneNode(true)));
        }
      }
      this.main = next;
      this.all('[data-item]').forEach((s) => {
        if ([...s.options].some((o) => o.value === next.id)) s.value = next.id;
      });
      const units = this.find('[data-units]');
      if (units) {
        units.min = next.min;
        units.step = next.step;
        units.value = next.min;
      }
      this.find('wantify-gallery')?.show(next.media);
      const thumb = doc.querySelector('[data-sticky] img');
      if (thumb) this.find('[data-sticky] img')?.replaceWith(thumb);
      const address = new URL(location.href);
      if (next.id) address.searchParams.set('variant', next.id);
      else address.searchParams.delete('variant');
      history.replaceState(history.state, '', address);
      this.message('');
      return true;
    } catch (e) {
      if (!req.signal.aborted) {
        this.variantError = true;
        this.message(this.copy.network, true);
      }
      return false;
    } finally {
      if (!req.signal.aborted) {
        this.loading = false;
        this.update();
      }
    }
  }
  async fetchVariant(params, signal) {
    const url = new URL(location.href);
    url.searchParams.delete('variant');
    url.searchParams.delete('option_values');
    url.searchParams.set('section_id', this.dataset.section);
    for (const [key, val] of Object.entries(params)) url.searchParams.set(key, val);
    const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
    if (!res.ok) throw Error();
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const next = JSON.parse(doc.querySelector('wf-landing [data-base]').textContent);
    if (params.variant && next.id !== String(params.variant)) throw Error();
    return { next, doc };
  }
  text(key, value) {
    const el = this.find(key);
    if (el) el.textContent = value;
  }
  note(key, value) {
    const el = this.find(key);
    if (el) {
      el.hidden = !value;
      el.textContent = value || '';
    }
  }
  update() {
    const main = this.main;
    this.text('[data-price]', main.id ? this.cash(main.price) : '—');
    this.note('[data-compare]', main.compare > main.price ? this.cash(main.compare) : '');
    this.note(
      '[data-saving]',
      main.compare > main.price
        ? this.copy.save + ' ' + Math.round(100 * (1 - main.price / main.compare)) + '%'
        : '',
    );
    for (const card of this.cards) {
      const o = this.order(card);
      const q = this.verified(o);
      const radio = card.querySelector('[data-offer]');
      radio.disabled = Boolean(this.busy) || (!o.valid && !card.querySelector('[data-picks]'));
      const picks = card.querySelector('[data-picks]');
      if (picks) picks.hidden = !radio.checked;
      const ready = o.valid && (!q || q.value);
      const price = q?.value ? q.value.total - o.accessoryAmount : o.amount;
      card.querySelector('[data-card-price]').textContent = ready ? this.cash(price) : q?.pending ? '…' : '—';
      const del = card.querySelector('[data-reference]');
      del.hidden = !ready || o.reference <= price;
      del.textContent = del.hidden ? '' : this.cash(o.reference);
      const percent = ready && o.retail > price ? Math.round((1 - price / o.retail) * 100) : 0;
      const savings = [];
      if (ready && o.retail > price) {
        if (card.dataset.savings !== 'percent') savings.push(this.cash(o.retail - price));
        if (card.dataset.savings !== 'money') savings.push(percent + '%');
      }
      card.querySelector('[data-discount]').textContent = savings.length
        ? ' · ' + this.copy.save + ' ' + savings.join(' / ')
        : '';
      card.querySelector('[data-unit]').textContent = !ready
        ? q?.pending
          ? this.copy.checking
          : this.copy.unavailable
        : o.units === 1
          ? this.copy.single
          : this.cash(Math.round(price / o.units)) +
            ' ' +
            (o.mixedPrices || price % o.units ? this.copy.average : this.copy.each);
    }
    const o = this.order();
    const q = this.verified(o);
    const ready = o.valid && !this.loading && !this.variantError && (!q || q.value);
    const total = ready ? this.cash(q?.value?.total ?? o.subtotal) : '—';
    this.text('[data-total]', total);
    this.text('[data-sticky-price]', total);
    const extra = this.find('[data-extra-variant]');
    if (extra) {
      const item = JSON.parse(extra.selectedOptions[0].dataset.variant);
      const amount = this.extra() && o.valid ? o.accessoryAmount : item.price;
      this.text('[data-extra-price]', this.cash(amount));
      this.note('[data-extra-compare]', item.compare > amount ? this.cash(item.compare) : '');
    }
    for (const b of this.all('[data-buy],[data-sticky-buy],[data-add-cart]')) {
      b.disabled =
        !ready ||
        Boolean(this.busy) ||
        Boolean(this.cartNeedsReview && (this.dataset.action === 'cart' || b.hasAttribute('data-add-cart')));
      b.setAttribute('aria-busy', String(Boolean(this.busy)));
    }
    this.all(
      '[data-option],[data-item],[data-slot-option],[data-extra],[data-extra-variant],[data-units]',
    ).forEach((e) => (e.disabled = Boolean(this.busy)));
    const slots = [...(this.selected()?.querySelectorAll('[data-slot]') || [])].map((el) =>
      this.slots.get(el),
    );
    if (slots.some((entry) => entry?.failed)) this.message(this.copy.network, true);
    else if (slots.some((entry) => entry?.pending)) this.message(this.copy.checking);
    else if (q?.error) this.message(q.error, true);
    else if (!o.valid && !this.variantError) this.message(this.copy.unavailable);
    this.dispatchEvent(new CustomEvent('wantify:change', { bubbles: true, detail: this.state }));
  }
  message(text, retry = false, cart = false) {
    const box = this.find('[data-status]');
    box.textContent = text;
    if (retry) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.retry = '';
      b.textContent = this.copy.retry;
      box.append(' ', b);
    }
    if (cart) {
      const a = document.createElement('a');
      a.href = this.dataset.cart;
      a.textContent = this.copy.view_cart;
      box.append(' ', a);
    }
  }
  retry() {
    this.message('');
    if (this.variantError) return this.resolve(this.lastParams);
    const failed = [...(this.selected()?.querySelectorAll('[data-slot]') || [])].filter(
      (el) => this.slots.get(el)?.failed,
    );
    if (failed.length) return Promise.all(failed.map((el) => this.resolveSlot(el)));
    this.quotes.clear();
    this.update();
  }
  setVariant(id) {
    if (this.busy || !/^\d+$/.test(String(id))) return Promise.resolve(false);
    return this.resolve({ variant: String(id) });
  }
  selectOffer(id) {
    const radio = this.cards.find((c) => c.dataset.id === id)?.querySelector('input');
    if (!radio || radio.disabled || this.busy) return false;
    radio.checked = true;
    this.message('');
    this.update();
    return true;
  }
  setQuantity(value) {
    const input = this.find('[data-units]');
    if (!input || this.busy || !Number.isSafeInteger(value)) return false;
    input.value = value;
    this.update();
    return true;
  }
  setUpsell(value) {
    const input = this.find('[data-extra]');
    if (!input || this.busy) return false;
    input.checked = Boolean(value);
    this.update();
    return true;
  }
  get state() {
    const order = this.order();
    const checked = this.quotes.get(this.quoteKey(order));
    return {
      ...order,
      valid: order.valid && !this.loading && !this.variantError && (!order.code || Boolean(checked?.value)),
      subtotal: checked?.value?.total ?? order.subtotal,
      currency: this.market.currency,
      offer: this.selected()?.dataset.id || 'single',
      variantId: this.main.id,
      quantity: order.units,
      upsell: Boolean(this.extra()),
    };
  }
  initSticky() {
    const bar = this.find('[data-sticky]'),
      buy = this.find('[data-buy]');
    if (!bar || !buy) return;
    const refresh = () => {
      this.frame = 0;
      const rect = buy.getBoundingClientRect();
      const mobile = matchMedia('(max-width: 849px)').matches;
      const show =
        mobile &&
        (bar.dataset.mode === 'after' ? rect.bottom <= 0 : rect.bottom <= 0 || rect.top >= innerHeight);
      bar.hidden = !show;
      document.body.classList.toggle('w3-bar-open', show);
    };
    const schedule = () => {
      if (!this.frame) this.frame = requestAnimationFrame(refresh);
    };
    for (const type of ['scroll', 'resize'])
      window.addEventListener(type, schedule, { passive: true, signal: this.life.signal });
    this.resize = new ResizeObserver(schedule);
    this.resize.observe(this);
    refresh();
  }
  async buy(action = this.dataset.action) {
    const order = this.order();
    if (this.busy || this.loading || this.variantError || !order.valid || this.find('[data-buy]')?.disabled)
      return;
    if (window.Shopify?.designMode) {
      this.message(this.copy.editor);
      return;
    }
    this.busy = true;
    this.message('');
    this.update();
    const request = new AbortController();
    const timer = setTimeout(() => request.abort(), 16000);
    let group = null,
      navigating = false;
    const displayed = this.verified(order)?.value?.total ?? order.subtotal;
    try {
      const quote = await quoteOffer(order, this.market, request.signal, this.copy);
      if (!this.isConnected) return;
      if (quote.total !== displayed) throw Error(this.copy.changed);
      if (action === 'cart') {
        const options = {
          method: 'POST',
          signal: request.signal,
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        };
        group = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
        const items = order.lines.map((l) => ({
          id: l.merchandiseId.split('/').pop(),
          quantity: l.quantity,
          properties: { _wantify_set: group },
        }));
        const add = await fetch(this.dataset.add, { ...options, body: JSON.stringify({ items }) });
        if (!add.ok) throw Error(this.copy.stock);
        let res = await fetch(this.dataset.cart + '.js', { signal: request.signal, cache: 'no-store' });
        if (!res.ok) throw Error(this.copy.cart_review);
        let cart = await res.json();
        if (order.code) {
          const codes = (cart.discount_codes || []).map((d) => d.code);
          if (!codes.some((c) => c.toLowerCase() === order.code.toLowerCase())) codes.push(order.code);
          res = await fetch(this.dataset.cart + '/update.js', {
            ...options,
            body: JSON.stringify({ discount: codes.join(',') }),
          });
          if (!res.ok) throw Error(this.copy.cart_review);
          cart = await res.json();
        }
        const lines = cart.items.filter((item) => item.properties?._wantify_set === group);
        const exact =
          lines.length === order.lines.length &&
          order.lines.every((l) =>
            lines.some(
              (i) =>
                String(i.variant_id) === l.merchandiseId.split('/').pop() &&
                i.quantity === l.quantity &&
                i.final_line_price === quote.lineAmounts[i.variant_id],
            ),
          );
        if (
          !exact ||
          cart.currency !== this.market.currency ||
          lines.reduce((sum, i) => sum + i.final_line_price, 0) !== quote.total
        )
          throw Error(this.copy.cart_review);
        location.assign(this.dataset.cart);
      } else location.assign(quote.url);
      navigating = true;
    } catch (e) {
      if (group) {
        try {
          const response = await fetch(this.dataset.cart + '.js', {
            cache: 'no-store',
            signal: AbortSignal.timeout(7000),
          });
          if (!response.ok) throw Error();
          const cart = await response.json();
          this.cartNeedsReview = cart.items.some((i) => i.properties?._wantify_set === group);
        } catch {
          this.cartNeedsReview = true;
        }
      }
      this.message(
        this.cartNeedsReview
          ? this.copy.cart_review
          : e.name === 'AbortError'
            ? this.copy.network
            : e.message,
        false,
        action === 'cart',
      );
    } finally {
      clearTimeout(timer);
      if (!navigating && this.isConnected) {
        this.busy = false;
        this.update();
      }
    }
  }
}
if (!customElements.get('wf-landing')) customElements.define('wf-landing', WantifyLanding);
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-wantify-action]'),
    hero = document.querySelector('wf-landing');
  if (!button || !hero) return;
  if (button.dataset.wantifyAction === 'buy') {
    e.preventDefault();
    hero.buy();
  }
  if (button.dataset.wantifyAction === 'choose') {
    e.preventDefault();
    const dest = hero.find('.w3-offers') || hero.find('[data-options]') || hero.find('[data-buy]');
    if (dest) {
      dest.tabIndex = -1;
      dest.focus({ preventScroll: true });
      dest.scrollIntoView({ block: 'center' });
    }
  }
});
document.addEventListener('click', (event) => {
  const step = event.target.closest('[data-film-step]');
  if (!step) return;
  const track = step.parentElement.nextElementSibling;
  const first = track.querySelector('figure');
  if (first)
    track.scrollBy({
      left: (first.offsetWidth + 12) * Number(step.dataset.filmStep),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
});
